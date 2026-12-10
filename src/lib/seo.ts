import { articles, sections, type Article } from './editorial';

type StructuredData = Record<string, unknown>;
type SeoOptions = { title: string; description: string; path: string; type?: 'website' | 'article'; unavailable?: boolean; schemas?: StructuredData[] };
export function jsonLd(data: StructuredData) {
 return { type: 'application/ld+json', children: JSON.stringify(data).replace(/</g, '\\u003c') };
}
export function pageSeo({ title, description, path, type = 'website', unavailable = false, schemas = [] }: SeoOptions) {
 const fullTitle = `${title} | OLTRE`;
 return {
  meta: [
   { title: fullTitle }, { name: 'description', content: description },
   { property: 'og:title', content: fullTitle }, { property: 'og:description', content: description },
   { property: 'og:type', content: type }, { property: 'og:url', content: path },
   { property: 'og:locale', content: 'it_IT' }, { property: 'og:site_name', content: 'OLTRE' },
   { name: 'twitter:card', content: 'summary_large_image' }, { name: 'twitter:title', content: fullTitle },
   { name: 'twitter:description', content: description },
   { name: 'robots', content: unavailable ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
  ],
  links: unavailable ? [] : [{ rel: 'canonical', href: path }],
  scripts: unavailable ? [] : schemas.map(jsonLd),
 };
}
export function breadcrumbs(items: { name: string; path: string }[]): StructuredData {
 return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.path })) };
}
export function collectionSchema(name: string, description: string, path: string, list: Article[]): StructuredData {
 return { '@context': 'https://schema.org', '@type': 'CollectionPage', name, description, url: path, inLanguage: 'it-IT', isPartOf: { '@id': '/#website' }, mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.title, url: `/articolo/${a.slug}` })) } };
}
export function homeSeo() {
 const title = 'Inchieste alimentari e acquisto consapevole';
 const description = 'Guardare oltre l’etichetta: inchieste sull’industria alimentare, trasparenza delle filiere e guide per scegliere cosa portare in tavola.';
 return pageSeo({ title, description, path: '/', schemas: [
  { '@context': 'https://schema.org', '@type': 'WebSite', '@id': '/#website', url: '/', name: 'OLTRE', alternateName: 'OLTRE — Guardare oltre l’etichetta', description, inLanguage: 'it-IT', publisher: { '@id': '/#organization' } },
  collectionSchema(title, description, '/', articles),
 ] });
}
export function sectionSeo(slug: string) {
 const section = sections.find(s => s.slug === slug); const path = `/sezione/${encodeURIComponent(slug)}`;
 if (!section) return pageSeo({ title: 'Sezione non disponibile', description: 'La sezione richiesta non è disponibile. Esplora gli approfondimenti di OLTRE.', path, unavailable: true });
 return pageSeo({ title: section.label, description: section.description, path, schemas: [collectionSchema(section.label, section.description, path, articles.filter(a => a.section === slug)), breadcrumbs([{ name: 'OLTRE', path: '/' }, { name: section.label, path }])] });
}
export function articleSeo(slug: string) {
 const article = articles.find(a => a.slug === slug); const path = `/articolo/${encodeURIComponent(slug)}`;
 if (!article) return pageSeo({ title: 'Articolo non disponibile', description: 'L’articolo richiesto non è disponibile. Esplora gli approfondimenti di OLTRE.', path, unavailable: true });
 const section = sections.find(s => s.slug === article.section);
 // Demo dates and relative image URLs must not be advertised as real publication dates or social images.
 return pageSeo({ title: article.title, description: article.excerpt, path, type: 'article', schemas: [
  { '@context': 'https://schema.org', '@type': 'Article', '@id': `${path}#article`, url: path, mainEntityOfPage: { '@type': 'WebPage', '@id': path }, headline: article.title, description: article.excerpt, inLanguage: 'it-IT', articleSection: section?.label ?? article.section, genre: 'Contenuto editoriale dimostrativo', author: { '@type': 'Organization', name: article.author }, publisher: { '@id': '/#organization' }, isAccessibleForFree: true, abstract: 'Esempio dimostrativo del formato editoriale OLTRE; non un’inchiesta pubblicata.', articleBody: article.bodyMarkdown.replace(/^#{1,6}\s+/gm, '') },
  breadcrumbs([{ name: 'OLTRE', path: '/' }, { name: section?.label ?? article.section, path: `/sezione/${article.section}` }, { name: article.title, path }]),
 ] });
}
export function aboutSeo() {
 const title = 'La testata e il nostro metodo'; const description = 'Scopri OLTRE: il progetto editoriale indipendente, il manifesto e il metodo per raccontare industria alimentare e acquisto consapevole.';
 return pageSeo({ title, description, path: '/la-testata', schemas: [
  { '@context': 'https://schema.org', '@type': 'AboutPage', name: title, description, url: '/la-testata', inLanguage: 'it-IT', mainEntity: { '@id': '/#organization' } },
  breadcrumbs([{ name: 'OLTRE', path: '/' }, { name: 'La testata', path: '/la-testata' }]),
 ] });
}
