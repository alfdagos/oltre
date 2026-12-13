import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import matter from "gray-matter";
import { collectFeedCandidates, readFeedConfiguration } from "./feed-collector";
import { getMarkdownArticleSlugs, parseMarkdownArticle } from "./markdown-articles";
import { readSourceMaterial } from "./source-reader";
import { generateEditorialDraft } from "./editorial-engine";
import { createOpenRouterModel } from "./openrouter-model";
import { saveReviewedDraft } from "./draft-storage";

if (process.env["EDITORIAL_SOURCES_APPROVED"] !== "true") {
  throw new Error("Editorial source usage has not been approved.");
}

const model = createOpenRouterModel();
const rules = readFileSync("EDITORIAL.md", "utf8");
const articlesDirectory = resolve("content", "articles");
const draftsDirectory = resolve("content", "drafts");

const publishedArticles = getMarkdownArticleSlugs(articlesDirectory)
  .map((slug) =>
    parseMarkdownArticle(
      readFileSync(resolve(articlesDirectory, `${slug}.md`), "utf8"),
      slug,
      resolve("public"),
    ),
  )
  .filter((article) => article.contentType === "editorial");

const pendingDrafts = existsSync(draftsDirectory)
  ? getMarkdownArticleSlugs(draftsDirectory).map((slug) => {
      const { data } = matter(readFileSync(resolve(draftsDirectory, `${slug}.md`), "utf8"));
      if (typeof data["title"] !== "string" || !Array.isArray(data["sources"])) {
        throw new Error(`Invalid stored draft: ${slug}`);
      }
      return {
        title: data["title"],
        sources: data["sources"],
      };
    })
  : [];

const feeds = await readFeedConfiguration();

const collection = await collectFeedCandidates(feeds, fetch, {
  publishedArticles: [...publishedArticles, ...pendingDrafts],
});

console.info(`Collected ${collection.candidates.length} eligible candidates.`);

if (collection.successfulFeeds === 0) {
  throw new Error("No source feed could be read.");
}

const sources: Awaited<ReturnType<typeof readSourceMaterial>>[] = [];

for (const candidate of collection.candidates) {
  const feed = feeds.find(
    (item) => item.name === candidate.feedName && item.publisher === candidate.publisher,
  );

  if (!feed) continue;

  try {
    sources.push(await readSourceMaterial(candidate, feed));
  } catch {
    console.warn(`Skipped unavailable source: ${candidate.url}`);
  }
}

if (collection.candidates.length > 0 && sources.length === 0) {
  throw new Error("No eligible source material could be retrieved.");
}

const focuses = ["prodotti-etichette", "altri-temi"] as const;
const usedSourceUrls = new Set<string>();
let generated = 0;

for (const focus of focuses) {
  const availableSources = sources.filter(
    (source) => !usedSourceUrls.has(source.candidate.url),
  );

  try {
    const result = await generateEditorialDraft(availableSources, rules, model, focus);

    for (const failure of result.failures) {
      console.warn(`Rejected source (${focus}): ${failure}`);
    }

    if (!result.draft) {
      console.warn(`No suitable editorial candidate for ${focus}.`);
      continue;
    }

    const sourceUrl = result.draft.sources[0]?.url;
    if (!sourceUrl) {
      console.error(`Reviewed draft without source (${focus}).`);
      continue;
    }

    usedSourceUrls.add(sourceUrl);

    try {
      const output = await saveReviewedDraft(result.draft);
      generated += 1;
      console.info(`Draft pending human review (${focus}): ${output}`);
    } catch (error) {
      console.error(
        `Could not save reviewed draft (${focus}):`,
        error instanceof Error ? error.message : String(error),
      );
    }
  } catch (error) {
    console.error(
      `Editorial generation failed (${focus}):`,
      error instanceof Error ? error.message : String(error),
    );
  }
}

console.info(`Editorial run completed: ${generated}/${focuses.length} drafts saved.`);
if (generated === 0) {
  console.warn("No reviewed drafts available for human approval.");
}
