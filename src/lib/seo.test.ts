import { describe, expect, it } from "vitest";
import { articles, sections } from "./editorial";
import {
  aboutSeo,
  articleSeo,
  breadcrumbs,
  collectionSchema,
  homeSeo,
  jsonLd,
  organizationSchema,
  sectionSeo,
} from "./seo";
import { absoluteAssetUrl, absolutePageUrl, createSitemapXml, SITE_URL } from "./site";

describe("Editorial SEO", () => {
  it("uses an absolute, self-referencing canonical and social URL for every page", () => {
    const pages = [
      { head: homeSeo(), path: "/" },
      { head: aboutSeo(), path: "/la-testata" },
      ...sections.map((section) => ({
        head: sectionSeo(section.slug),
        path: `/sezione/${section.slug}`,
      })),
      ...articles.map((article) => ({
        head: articleSeo(article.slug),
        path: `/articolo/${article.slug}`,
      })),
    ];

    for (const { head, path } of pages) {
      const expectedUrl = absolutePageUrl(path);
      expect(head.links).toEqual([{ rel: "canonical", href: expectedUrl }]);
      expect(head.meta.find((meta) => meta.property === "og:url")?.content).toBe(expectedUrl);
      expect(head.meta.find((meta) => meta.property === "og:image")?.content).toMatch(
        /^https:\/\/alfdagos\.github\.io\/oltre\/images\/.+\.jpg$/,
      );
      expect(head.meta.find((meta) => meta.name === "twitter:image")?.content).toBe(
        head.meta.find((meta) => meta.property === "og:image")?.content,
      );
    }
  });

  it("publishes only absolute URLs in organization, article, and breadcrumb data", () => {
    const organization = organizationSchema();
    expect(organization["@id"]).toBe(absolutePageUrl("/#organization"));
    expect(organization.url).toBe(absolutePageUrl("/"));

    const head = articleSeo("olio-extravergine");
    const article = JSON.parse(head.scripts[0]?.children ?? "{}");
    expect(article.url).toBe(absolutePageUrl("/articolo/olio-extravergine"));
    expect(article.image.url).toBe(absoluteAssetUrl(articles[0]!.image));
    expect(article.publisher["@id"]).toBe(absolutePageUrl("/#organization"));
    expect(article).not.toHaveProperty("datePublished");
    expect(article).not.toHaveProperty("dateModified");

    const crumbs = JSON.parse(head.scripts[1]?.children ?? "{}");
    expect(crumbs.itemListElement.map((item: { item: string }) => item.item)).toEqual([
      absolutePageUrl("/"),
      absolutePageUrl("/sezione/inchieste"),
      absolutePageUrl("/articolo/olio-extravergine"),
    ]);
  });

  it("describes article pages and visible images for social previews", () => {
    const head = articleSeo("olio-extravergine");
    expect(head.meta.find((meta) => meta.property === "og:type")?.content).toBe("article");
    expect(head.meta.find((meta) => meta.property === "og:image:alt")?.content).toBe(
      articles[0]?.alt,
    );
    expect(head.meta.find((meta) => meta.name === "twitter:card")?.content).toBe(
      "summary_large_image",
    );
    expect(head.meta.find((meta) => meta.name === "robots")?.content).toContain("index, follow");
  });

  it("marks unavailable pages noindex without canonical, social URL, or structured data", () => {
    const head = articleSeo("inesistente");
    expect(head.meta.find((meta) => meta.name === "robots")?.content).toBe("noindex, follow");
    expect(head.meta.find((meta) => meta.property === "og:url")).toBeUndefined();
    expect(head.links).toEqual([]);
    expect(head.scripts).toEqual([]);
  });

  it("uses absolute article URLs in collection structured data", () => {
    const data = JSON.parse(sectionSeo("etichette").scripts[0]?.children ?? "{}");
    expect(data.mainEntity.itemListElement.map((item: { url: string }) => item.url)).toEqual([
      absolutePageUrl("/articolo/senza-zuccheri"),
      absolutePageUrl("/articolo/origine-ingredienti"),
    ]);
  });

  it("builds a sitemap with unique absolute URLs under the GitHub Pages project path", () => {
    const xml = createSitemapXml(["/", "/", "/articolo/olio-extravergine"]);
    expect(xml.match(/<loc>/g)).toHaveLength(2);
    expect(xml).toContain(`<loc>${SITE_URL}</loc>`);
    expect(xml).toContain(
      `<loc>${absolutePageUrl("/articolo/olio-extravergine")}</loc>`,
    );
    expect(xml).not.toContain("lovable");
  });

  it("keeps collection and breadcrumb URLs absolute", () => {
    const data = collectionSchema("Inchieste", "Descrizione", "/sezione/inchieste", articles);
    expect(data.url).toBe(absolutePageUrl("/sezione/inchieste"));
    const breadcrumb = breadcrumbs([{ name: "OLTRE", path: "/" }]);
    expect(breadcrumb.itemListElement[0]?.item).toBe(absolutePageUrl("/"));
  });

  it("escapes closing script content in structured data", () => {
    expect(jsonLd({ name: "</script>" }).children).toBe('{"name":"\\u003c/script>"}');
  });
});
