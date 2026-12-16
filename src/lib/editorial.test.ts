import { describe, expect, it } from "vitest";
import { articles, searchArticles } from "./editorial";

describe("Editorial search filters", () => {
  it("filters by section even without a query", () => {
    expect(searchArticles("", "etichette").map((article) => article.slug)).toEqual([
      "chobani-lancia-creamer-per-caffe-senza-zucchero-aggiunto-cosa-c-e-in-etichetta",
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
      "chobani-lancia-creamer-per-caffe-senza-zucchero-aggiunto-cosa-c-e-in-etichetta",
      "senza-zuccheri",
    ]);
    expect(searchArticles("zuccheri", "inchieste")).toEqual([]);
  });

  it("orders the homepage articles by publication date, newest first", () => {
    const dates = articles.map((article) => article.publishedAt);
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
    expect(searchArticles("").map((article) => article.publishedAt)).toEqual(
      articles.map((article) => article.publishedAt),
    );
  });

  it("sorts publication dates oldest first within a section", () => {
    expect(searchArticles("", "etichette", "oldest").map((article) => article.slug)).toEqual([
      "origine-ingredienti",
      "senza-zuccheri",
      "chobani-lancia-creamer-per-caffe-senza-zucchero-aggiunto-cosa-c-e-in-etichetta",
    ]);
  });

  it("does not mutate the editorial ordering", () => {
    const original = articles.map((article) => article.slug);
    searchArticles("", "all", "oldest");
    expect(articles.map((article) => article.slug)).toEqual(original);
  });
});
