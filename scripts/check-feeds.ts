import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { collectFeedCandidates, readFeedConfiguration } from "./feed-collector";
import { getMarkdownArticleSlugs, parseMarkdownArticle } from "./markdown-articles";

const articlesDirectory = resolve("content", "articles");
const publicDirectory = resolve("public");

const publishedArticles = getMarkdownArticleSlugs(articlesDirectory)
  .map((slug) =>
    parseMarkdownArticle(
      readFileSync(resolve(articlesDirectory, `${slug}.md`), "utf8"),
      slug,
      publicDirectory,
    ),
  )
  .filter((article) => article.contentType === "editorial");

const feeds = await readFeedConfiguration();
const result = await collectFeedCandidates(feeds, fetch, { publishedArticles });

for (const warning of result.warnings) {
  console.warn(`WARN ${warning}`);
}

console.info(
  `Read ${result.successfulFeeds}/${feeds.length} feed(s); ${result.candidates.length} candidate(s).`,
);
for (const candidate of result.candidates) {
  console.info(
    `${candidate.publishedAt}\t${candidate.publisher}\t${candidate.title}\t${candidate.url}`,
  );
}

if (result.successfulFeeds === 0) {
  console.error("No configured feed could be read.");
}
if (result.failedFeeds > 0 || result.successfulFeeds === 0) process.exitCode = 1;
