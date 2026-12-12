import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import matter from "gray-matter";
import { validateDraft } from "./editorial-draft";
import {
  assertDailyEditorialArticleLimit,
  getMarkdownArticleSlugs,
  parseMarkdownArticle,
} from "./markdown-articles";

const [identifier, image, alt, author, confirmation] = process.argv.slice(2);

if (
  !identifier ||
  !/^[a-f0-9]{24}$/.test(identifier) ||
  !image ||
  !alt?.trim() ||
  !author?.trim() ||
  confirmation !== "--approve"
) {
  throw new Error(
    'Usage: bun run scripts/approve-draft.ts <draft-id> <image> "<alt>" "<author>" --approve',
  );
}

const input = resolve("content", "drafts", `${identifier}.md`);
const parsed = matter(await readFile(input, "utf8"));

if (parsed.data["status"] !== "pending-human-review") {
  throw new Error("Draft is not pending human review.");
}

const slug = parsed.data["proposedSlug"];

if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  throw new Error("Invalid proposed article slug.");
}

const draft = validateDraft({
  title: parsed.data["title"],
  excerpt: parsed.data["excerpt"],
  section: parsed.data["section"],
  tags: parsed.data["tags"],
  bodyMarkdown: parsed.content,
});

const { bodyMarkdown, ...metadata } = draft;

const markdown = matter.stringify(`${bodyMarkdown}\n`, {
  ...metadata,
  contentType: "editorial",
  publishedAt: new Date().toISOString(),
  image,
  alt,
  imageCaption: "Immagine illustrativa",
  author,
  minutes: Math.max(1, Math.ceil(bodyMarkdown.split(/\s+/).length / 200)),
  sources: parsed.data["sources"],
});

const publicDirectory = resolve("public");
const approvedArticle = parseMarkdownArticle(markdown, slug, publicDirectory);
const articlesDirectory = resolve("content", "articles");
const existingArticles = await Promise.all(
  getMarkdownArticleSlugs(articlesDirectory).map(async (existingSlug) =>
    parseMarkdownArticle(
      await readFile(resolve(articlesDirectory, `${existingSlug}.md`), "utf8"),
      existingSlug,
      publicDirectory,
    ),
  ),
);
assertDailyEditorialArticleLimit([...existingArticles, approvedArticle]);

const output = resolve(articlesDirectory, `${slug}.md`);

await writeFile(output, markdown, {
  encoding: "utf8",
  flag: "wx",
});

console.info(`Approved article: ${output}`);
