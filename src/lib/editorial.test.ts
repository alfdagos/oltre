import { describe, expect, it } from "vitest";
import { articles, searchArticles } from "./editorial";

describe("Editorial search filters", () => {
  it("filters by section even without a query", () => {
    expect(searchArticles("", "etichette").map((article) => article.slug)).toEqual([
      "senza-zuccheri",
      "origine-ingredienti",
    ]);
  });

  it("searches tags along with article text", () => {
    expect(searchArticles("claim-nutrizionali").map((article) => article.slug)).toEqual([
      "senza-zuccheri",
    ]);
  });

  it("combines the query with the section filter", () => {
    expect(searchArticles("  ZUCCHERI  ", "etichette").map((article) => article.slug)).toEqual([
      "senza-zuccheri",
    ]);
    expect(searchArticles("zuccheri", "inchieste")).toEqual([]);
  });

  it("orders the homepage articles by publication date, newest first", () => {
    expect(articles.map((article) => article.publishedAt)).toEqual([
      "2026-12-12T08:08:37.713Z",
      "2026-12-10",
      "2026-12-09",
      "2026-12-08",
      "2026-12-06",
      "2026-12-04",
      "2026-12-02",
    ]);
    expect(searchArticles("").map((article) => article.publishedAt)).toEqual(
      articles.map((article) => article.publishedAt),
    );
  });

  it("sorts publication dates oldest first within a section", () => {
    expect(searchArticles("", "etichette", "oldest").map((article) => article.slug)).toEqual([
      "origine-ingredienti",
      "senza-zuccheri",
    ]);
  });

  it("does not mutate the editorial ordering", () => {
    const original = articles.map((article) => article.slug);
    searchArticles("", "all", "oldest");
    expect(articles.map((article) => article.slug)).toEqual(original);
  });
});
