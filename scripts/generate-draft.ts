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

const result = await generateEditorialDraft(sources, rules, model);

if (result.draft) {
  const output = await saveReviewedDraft(result.draft);
  console.info(`Draft pending human review: ${output}`);
} else if (result.failures.length > 0) {
  throw new Error("No editorial draft passed validation and review.");
} else {
  console.info("No suitable editorial candidate.");
}
