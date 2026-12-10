import markdownArticles from "virtual:oltre-markdown-articles";
import type { Article } from "./article-types";
import { sections } from "./sections";

export { sections } from "./sections";
export type { Article } from "./article-types";

const imageUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const market = { url: imageUrl("images/market.jpg") };

export const articles: Article[] = markdownArticles
  .map((article) => ({ ...article, image: imageUrl(article.image) }))
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));

export type SearchOrder = "newest" | "oldest";

// Publication dates are illustrative, like the demo editorial content.
export function searchArticles(query: string, section = "all", order: SearchOrder = "newest") {
  const normalized = query.trim().toLocaleLowerCase("it");
  return articles
    .filter(
      (article) =>
        (section === "all" || article.section === section) &&
        `${article.title} ${article.excerpt} ${
          sections.find((item) => item.slug === article.section)?.label ?? ""
        } ${article.tags.join(" ")}`
          .toLocaleLowerCase("it")
          .includes(normalized),
    )
    .sort(
      (a, b) =>
        (order === "oldest" ? 1 : -1) * a.publishedAt.localeCompare(b.publishedAt) ||
        a.slug.localeCompare(b.slug),
    );
}

export function formatArticleDate(date: string) {
  const value = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00Z` : date;
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
