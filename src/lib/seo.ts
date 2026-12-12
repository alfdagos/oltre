import { articles, market, sections, type Article } from "./editorial";
import { absoluteAssetUrl, absolutePageUrl } from "./site";
import type { InformationPage } from "./information";

type StructuredData = Record<string, unknown>;
type SeoOptions = {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
  unavailable?: boolean;
  noindex?: boolean;
  schemas?: StructuredData[];
};

const organizationId = absolutePageUrl("/#organization");
const websiteId = absolutePageUrl("/#website");

export function jsonLd(data: StructuredData) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}

export function organizationSchema(): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId,
    name: "OLTRE",
    url: absolutePageUrl("/"),
    description:
      "Progetto editoriale indipendente italiano dedicato alla trasparenza dell’industria alimentare e all’acquisto consapevole.",
  };
}

export function pageSeo({
  title,
  description,
  path,
  type = "website",
  image,
  imageAlt,
  unavailable = false,
  noindex = false,
  schemas = [],
}: SeoOptions) {
  const fullTitle = `${title} | OLTRE`;
  const canonicalUrl = absolutePageUrl(path);
  const socialImage = image ? absoluteAssetUrl(image) : undefined;

  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      ...(!unavailable ? [{ property: "og:url", content: canonicalUrl }] : []),
      { property: "og:locale", content: "it_IT" },
      { property: "og:site_name", content: "OLTRE" },
      ...(socialImage
        ? [
            { property: "og:image", content: socialImage },
            { property: "og:image:secure_url", content: socialImage },
            { property: "og:image:type", content: "image/jpeg" },
            { property: "og:image:alt", content: imageAlt ?? title },
            { name: "twitter:image", content: socialImage },
            { name: "twitter:image:alt", content: imageAlt ?? title },
          ]
        : []),
      { name: "twitter:card", content: socialImage ? "summary_large_image" : "summary" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      {
        name: "robots",
        content:
          unavailable || noindex
            ? "noindex, follow"
            : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
    ],
    links: unavailable ? [] : [{ rel: "canonical", href: canonicalUrl }],
    scripts: unavailable ? [] : schemas.map(jsonLd),
  };
}

export function breadcrumbs(items: { name: string; path: string }[]): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolutePageUrl(item.path),
    })),
  };
}

export function collectionSchema(
  name: string,
  description: string,
  path: string,
  list: Article[],
): StructuredData {
  const url = absolutePageUrl(path);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": url,
    name,
    description,
    url,
    inLanguage: "it-IT",
    isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: list.length,
      itemListElement: list.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: article.title,
        url: absolutePageUrl(`/articolo/${encodeURIComponent(article.slug)}`),
      })),
    },
  };
}

export function homeSeo() {
  const title = "Inchieste alimentari e acquisto consapevole";
  const description =
    "Guardare oltre l’etichetta: inchieste sull’industria alimentare, trasparenza delle filiere e guide per scegliere cosa portare in tavola.";
  const lead = articles[0];

  return pageSeo({
    title,
    description,
    path: "/",
    ...(lead ? { image: lead.image, imageAlt: lead.alt } : {}),
    schemas: [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": websiteId,
        url: absolutePageUrl("/"),
        name: "OLTRE",
        alternateName: "OLTRE — Guardare oltre l’etichetta",
        description,
        inLanguage: "it-IT",
        publisher: { "@id": organizationId },
      },
      collectionSchema(title, description, "/", articles),
    ],
  });
}

export function sectionSeo(slug: string) {
  const section = sections.find((item) => item.slug === slug);
  const path = `/sezione/${encodeURIComponent(slug)}`;
  if (!section) {
    return pageSeo({
      title: "Sezione non disponibile",
      description: "La sezione richiesta non è disponibile. Esplora gli approfondimenti di OLTRE.",
      path,
      unavailable: true,
    });
  }

  const sectionArticles = articles.filter((article) => article.section === slug);
  const lead = sectionArticles[0];

  return pageSeo({
    title: section.label,
    description: section.description,
    path,
    ...(lead ? { image: lead.image, imageAlt: lead.alt } : {}),
    schemas: [
      collectionSchema(section.label, section.description, path, sectionArticles),
      breadcrumbs([
        { name: "OLTRE", path: "/" },
        { name: section.label, path },
      ]),
    ],
  });
}

export function articleSeo(slug: string) {
  const article = articles.find((item) => item.slug === slug);
  const path = `/articolo/${encodeURIComponent(slug)}`;
  if (!article) {
    return pageSeo({
      title: "Articolo non disponibile",
      description: "L’articolo richiesto non è disponibile. Esplora gli approfondimenti di OLTRE.",
      path,
      unavailable: true,
    });
  }

  const section = sections.find((item) => item.slug === article.section);
  const articleUrl = absolutePageUrl(path);

  return pageSeo({
    title: article.title,
    description: article.excerpt,
    path,
    type: "article",
    image: article.image,
    imageAlt: article.alt,
    schemas: [
      articleSchema(article, articleUrl, section?.label ?? article.section),
      breadcrumbs([
        { name: "OLTRE", path: "/" },
        { name: section?.label ?? article.section, path: `/sezione/${article.section}` },
        { name: article.title, path },
      ]),
    ],
  });
}

export function articleSchema(
  article: Article,
  articleUrl: string,
  sectionName: string,
): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${articleUrl}#article`,
    url: articleUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    headline: article.title,
    description: article.excerpt,
    image: {
      "@type": "ImageObject",
      url: absoluteAssetUrl(article.image),
      caption: article.imageCaption,
    },
    inLanguage: "it-IT",
    articleSection: sectionName,
    genre:
      article.contentType === "demo" ? "Contenuto editoriale dimostrativo" : "Articolo editoriale",
    author: { "@type": "Organization", name: article.author },
    publisher: { "@id": organizationId },
    isAccessibleForFree: true,
    ...(article.contentType === "editorial"
      ? { datePublished: article.publishedAt }
      : {
          abstract:
            "Esempio dimostrativo del formato editoriale OLTRE; non un’inchiesta pubblicata.",
        }),
    ...(article.sources.length > 0
      ? {
          citation: article.sources.map((source) => ({
            "@type": "CreativeWork",
            name: source.title,
            url: source.url,
            publisher: { "@type": "Organization", name: source.publisher },
            datePublished: source.date,
          })),
        }
      : {}),
    articleBody: article.bodyMarkdown.replace(/^#{1,6}\s+/gm, ""),
  };
}

export function aboutSeo() {
  const title = "La testata e il nostro metodo";
  const description =
    "Scopri OLTRE: il progetto editoriale indipendente, il manifesto e il metodo per raccontare industria alimentare e acquisto consapevole.";

  return pageSeo({
    title,
    description,
    path: "/la-testata",
    image: market.url,
    imageAlt: "Banchi di frutta e verdura al mercato",
    schemas: [
      {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": absolutePageUrl("/la-testata"),
        name: title,
        description,
        url: absolutePageUrl("/la-testata"),
        inLanguage: "it-IT",
        mainEntity: { "@id": organizationId },
      },
      breadcrumbs([
        { name: "OLTRE", path: "/" },
        { name: "La testata", path: "/la-testata" },
      ]),
    ],
  });
}

export function informationPageSeo(page: InformationPage) {
  const path = `/${page.slug}`;

  return pageSeo({
    title: page.title,
    description: page.description,
    path,
    noindex: true,
    schemas: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": absolutePageUrl(path),
        name: page.title,
        description: page.description,
        url: absolutePageUrl(path),
        inLanguage: "it-IT",
        isPartOf: { "@id": websiteId },
      },
      breadcrumbs([
        { name: "OLTRE", path: "/" },
        { name: page.title, path },
      ]),
    ],
  });
}
