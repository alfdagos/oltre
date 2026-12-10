import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMarkdownArticle } from "../../scripts/markdown-articles";

const publicDirectory = resolve(process.cwd(), "public");
const source = `---
title: "Titolo di prova"
excerpt: "Descrizione di prova"
publishedAt: "2026-12-10"
section: inchieste
order: 0
image: images/olive.jpg
alt: "Olive su un piano"
imageCaption: "Immagine illustrativa"
minutes: 3
author: "Redazione OLTRE"
---

Testo dell’articolo.

## Un sottotitolo
`;

describe("Markdown article loading", () => {
  it("parses metadata and preserves the Markdown body", () => {
    const article = parseMarkdownArticle(source, "articolo-di-prova", publicDirectory);

    expect(article).toMatchObject({
      slug: "articolo-di-prova",
      title: "Titolo di prova",
      section: "inchieste",
      image: "images/olive.jpg",
      bodyMarkdown: "Testo dell’articolo.\n\n## Un sottotitolo",
    });
  });

  it("rejects front matter that references an unknown section", () => {
    expect(() =>
      parseMarkdownArticle(source.replace("section: inchieste", "section: inesistente"), "prova", publicDirectory),
    ).toThrow(/Invalid front matter/);
  });

  it("rejects images outside public/", () => {
    expect(() =>
      parseMarkdownArticle(source.replace("images/olive.jpg", "../src/styles.css"), "prova", publicDirectory),
    ).toThrow(/Invalid front matter/);
  });
});
