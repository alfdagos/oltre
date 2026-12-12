import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import matter from "gray-matter";
import type { Plugin, ViteDevServer } from "vite";
import { z } from "zod";
import type { Article } from "../src/lib/article-types";
import { sectionSlugs, sections } from "../src/lib/sections";
import { createSitemapXml } from "../src/lib/site";

const virtualModuleId = "virtual:oltre-markdown-articles";
const resolvedVirtualModuleId = `\0${virtualModuleId}`;
const maxEditorialArticlesPerUtcDay = 3;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

function isIsoDate(value: string) {
  if (!datePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isIsoUtcTimestamp(value: string) {
  if (!timestampPattern.test(value)) return false;
  const date = new Date(value);
  const normalizedValue = value.includes(".") ? value : value.replace(/Z$/, ".000Z");
  return Number.isFinite(date.getTime()) && date.toISOString() === normalizedValue;
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const sourceSchema = z
  .object({
    title: z.string().trim().min(1),
    url: z
      .string()
      .url()
      .refine((value) => isHttpsUrl(value), "Source URLs must use HTTPS."),
    publisher: z.string().trim().min(1),
    date: z.string().refine(isIsoDate, "Use a valid YYYY-MM-DD source date."),
  })
  .strict();

const articleMetadataSchema = z
  .object({
    title: z.string().trim().min(1),
    excerpt: z.string().trim().min(1),
    contentType: z.enum(["demo", "editorial"]),
    publishedAt: z.string(),
    section: z.enum(sectionSlugs),
    image: z.string().regex(/^images\/[A-Za-z0-9._/-]+$/),
    alt: z.string().trim().min(1),
    imageCaption: z.string().trim().min(1),
    minutes: z.number().int().positive(),
    author: z.string().trim().min(1),
    sources: z.array(sourceSchema).default([]),
    tags: z.array(z.string().trim().min(1)).default([]),
  })
  .strict()
  .superRefine((article, context) => {
    if (article.contentType === "demo" && !isIsoDate(article.publishedAt)) {
      context.addIssue({
        code: "custom",
        path: ["publishedAt"],
        message: "Demo articles must use a valid YYYY-MM-DD date.",
      });
    }

    if (article.contentType === "editorial") {
      if (!isIsoUtcTimestamp(article.publishedAt)) {
        context.addIssue({
          code: "custom",
          path: ["publishedAt"],
          message: "Editorial articles must use a valid UTC ISO timestamp.",
        });
      }

      if (article.sources.length === 0) {
        context.addIssue({
          code: "custom",
          path: ["sources"],
          message: "Editorial articles require at least one source.",
        });
      }
    }
  });

function getArticleFileMap(directory: string) {
  const files = new Map<string, string>();

  if (!existsSync(directory)) return files;

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || extname(entry.name) !== ".md") continue;

    const slug = entry.name.slice(0, -3);
    if (!slugPattern.test(slug)) {
      throw new Error(
        `Invalid Markdown article filename "${entry.name}": expected a lowercase slug.`,
      );
    }

    const key = slug.toLowerCase();
    if (files.has(key)) {
      throw new Error(`Duplicate Markdown article slug "${slug}".`);
    }
    files.set(key, entry.name);
  }

  return files;
}

export function getMarkdownArticleSlugs(directory: string) {
  return [...getArticleFileMap(directory).keys()].sort();
}

export function assertDailyEditorialArticleLimit(
  articles: readonly Pick<Article, "contentType" | "publishedAt" | "slug">[],
) {
  const counts = new Map<string, number>();

  for (const article of articles) {
    if (article.contentType !== "editorial") continue;

    const date = article.publishedAt.slice(0, 10);
    const count = (counts.get(date) ?? 0) + 1;
    counts.set(date, count);

    if (count > maxEditorialArticlesPerUtcDay) {
      throw new Error(
        `At most ${maxEditorialArticlesPerUtcDay} editorial articles may be published on ${date} UTC.`,
      );
    }
  }
}

export function parseMarkdownArticle(
  source: string,
  slug: string,
  publicDirectory: string,
): Article {
  if (!slugPattern.test(slug)) {
    throw new Error(`Invalid Markdown article slug "${slug}".`);
  }

  const parsed = matter(source);
  const metadata = articleMetadataSchema.safeParse(parsed.data);
  if (!metadata.success) {
    throw new Error(`Invalid front matter for "${slug}.md": ${metadata.error.message}`);
  }

  const bodyMarkdown = parsed.content.trim();
  if (!bodyMarkdown) {
    throw new Error(`Markdown article "${slug}.md" has no body.`);
  }

  const publicRoot = resolve(publicDirectory);
  const imagePath = resolve(publicRoot, metadata.data.image);
  const imageRelativePath = relative(publicRoot, imagePath);
  if (
    imageRelativePath === ".." ||
    imageRelativePath.startsWith(`..${sep}`) ||
    isAbsolute(imageRelativePath) ||
    !existsSync(imagePath)
  ) {
    throw new Error(`Image "${metadata.data.image}" for "${slug}.md" must exist under public/.`);
  }

  return { ...metadata.data, slug, bodyMarkdown };
}

function reloadMarkdownArticles(server: ViteDevServer, directory: string, file: string) {
  const resolvedDirectory = resolve(directory);
  const resolvedFile = resolve(file);
  if (dirname(resolvedFile) !== resolvedDirectory || extname(resolvedFile) !== ".md") return;

  const module = server.moduleGraph.getModuleById(resolvedVirtualModuleId);
  if (module) server.moduleGraph.invalidateModule(module);
  server.ws.send({ type: "full-reload" });
}

export function createMarkdownArticlesPlugin(
  articlesDirectory: string,
  publicDirectory: string,
): Plugin {
  return {
    name: "oltre-markdown-articles",
    resolveId(id) {
      return id === virtualModuleId ? resolvedVirtualModuleId : null;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return null;

      const articleFiles = getArticleFileMap(articlesDirectory);
      const articles = [...articleFiles.entries()].map(([slug, filename]) => {
        const file = join(articlesDirectory, filename);
        this.addWatchFile(file);
        return parseMarkdownArticle(readFileSync(file, "utf8"), slug, publicDirectory);
      });
      assertDailyEditorialArticleLimit(articles);

      return `export default ${JSON.stringify(articles)};`;
    },
    generateBundle() {
      const routes = [
        "/",
        "/la-testata",
        ...sections.map((section) => `/sezione/${encodeURIComponent(section.slug)}`),
        ...getMarkdownArticleSlugs(articlesDirectory).map(
          (slug) => `/articolo/${encodeURIComponent(slug)}`,
        ),
      ];

      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: createSitemapXml(routes),
      });
    },
    configureServer(server) {
      server.watcher.add(articlesDirectory);
      const onArticleChange = (_event: string, file: string) =>
        reloadMarkdownArticles(server, articlesDirectory, file);
      server.watcher.on("add", onArticleChange);
      server.watcher.on("change", onArticleChange);
      server.watcher.on("unlink", onArticleChange);

      return () => {
        server.watcher.off("add", onArticleChange);
        server.watcher.off("change", onArticleChange);
        server.watcher.off("unlink", onArticleChange);
      };
    },
  };
}
