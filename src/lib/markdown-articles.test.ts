import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertDailyEditorialArticleLimit,
  parseMarkdownArticle,
} from "../../scripts/markdown-articles";

const publicDirectory = resolve(process.cwd(), "public");
const demoSource = `---
title: "Titolo di prova"
excerpt: "Descrizione di prova"
contentType: demo
publishedAt: "2026-12-10"
section: inchieste
image: images/olive.jpg
alt: "Olive su un piano"
imageCaption: "Immagine illustrativa"
minutes: 3
author: "Redazione OLTRE"
---

Testo dell’articolo.

## Un sottotitolo
`;
const editorialSource = demoSource
  .replace("contentType: demo", "contentType: editorial")
  .replace('publishedAt: "2026-12-10"', 'publishedAt: "2026-12-10T12:30:00Z"')
  .replace(
    "section: inchieste",
    `sources:
  - title: "Regolamento (CE) n. 1924/2006"
    url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/ita"
    publisher: "Parlamento europeo e Consiglio dell’Unione europea"
    date: "2006-12-30"
tags:
  - claim-nutrizionali
section: inchieste`,
  );

describe("Markdown article loading", () => {
  it("allows up to three editorial articles per UTC publication date", () => {
    expect(() =>
      assertDailyEditorialArticleLimit([
        { contentType: "editorial", publishedAt: "2026-12-12T08:00:00Z", slug: "uno" },
        { contentType: "editorial", publishedAt: "2026-12-12T12:00:00Z", slug: "due" },
        { contentType: "editorial", publishedAt: "2026-12-12T18:00:00Z", slug: "tre" },
      ]),
    ).not.toThrow();
  });

  it("rejects a fourth editorial article on the same UTC date", () => {
    expect(() =>
      assertDailyEditorialArticleLimit([
        { contentType: "editorial", publishedAt: "2026-12-12T08:00:00Z", slug: "uno" },
        { contentType: "editorial", publishedAt: "2026-12-12T12:00:00Z", slug: "due" },
        { contentType: "editorial", publishedAt: "2026-12-12T18:00:00Z", slug: "tre" },
        { contentType: "editorial", publishedAt: "2026-12-12T23:00:00Z", slug: "quattro" },
      ]),
    ).toThrow(/At most 3 editorial articles may be published on 2026-12-12 UTC/);
  });

  it("counts editorial articles separately by UTC date and ignores demo content", () => {
    expect(() =>
      assertDailyEditorialArticleLimit([
        { contentType: "editorial", publishedAt: "2026-12-12T08:00:00Z", slug: "uno" },
        { contentType: "editorial", publishedAt: "2026-12-12T12:00:00Z", slug: "due" },
        { contentType: "editorial", publishedAt: "2026-12-13T08:00:00Z", slug: "tre" },
        { contentType: "demo", publishedAt: "2026-12-12", slug: "demo" },
      ]),
    ).not.toThrow();
  });

  it("parses demo articles without sources and preserves their Markdown body", () => {
    const article = parseMarkdownArticle(demoSource, "articolo-di-prova", publicDirectory);

    expect(article).toMatchObject({
      slug: "articolo-di-prova",
      contentType: "demo",
      title: "Titolo di prova",
      section: "inchieste",
      image: "images/olive.jpg",
      sources: [],
      tags: [],
      bodyMarkdown: "Testo dell’articolo.\n\n## Un sottotitolo",
    });
  });

  it("parses source-backed editorial metadata and UTC publication timestamps", () => {
    const article = parseMarkdownArticle(editorialSource, "articolo-verificato", publicDirectory);

    expect(article).toMatchObject({
      contentType: "editorial",
      publishedAt: "2026-12-10T12:30:00Z",
      sources: [
        {
          title: "Regolamento (CE) n. 1924/2006",
          url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/ita",
          date: "2006-12-30",
        },
      ],
      tags: ["claim-nutrizionali"],
    });
  });

  it("requires at least one source for editorial articles", () => {
    expect(() =>
      parseMarkdownArticle(
        editorialSource.replace(/sources:[\s\S]*?tags:/, "tags:"),
        "senza-fonti",
        publicDirectory,
      ),
    ).toThrow(/at least one source/i);
  });

  it("requires HTTPS source URLs and valid source dates", () => {
    expect(() =>
      parseMarkdownArticle(
        editorialSource.replace("https://", "http://"),
        "http-fonte",
        publicDirectory,
      ),
    ).toThrow(/Invalid front matter/);
    expect(() =>
      parseMarkdownArticle(
        editorialSource.replace('date: "2006-12-30"', 'date: "2006-02-30"'),
        "data-fonte",
        publicDirectory,
      ),
    ).toThrow(/Invalid front matter/);
  });

  it("rejects front matter that references an unknown section", () => {
    expect(() =>
      parseMarkdownArticle(
        demoSource.replace("section: inchieste", "section: inesistente"),
        "prova",
        publicDirectory,
      ),
    ).toThrow(/Invalid front matter/);
  });

  it("rejects images outside public/", () => {
    expect(() =>
      parseMarkdownArticle(
        demoSource.replace("images/olive.jpg", "../src/styles.css"),
        "prova",
        publicDirectory,
      ),
    ).toThrow(/Invalid front matter/);
  });
});
