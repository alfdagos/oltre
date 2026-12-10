import { describe, expect, it } from 'vitest';
import { articles, sections } from './editorial';
import { homeSeo, articleSeo, sectionSeo, aboutSeo, jsonLd } from './seo';

describe('Editorial SEO', () => {
 it('gives every content page a self-referencing canonical and og:url', () => {
  const pages = [{ head: homeSeo(), path: '/' }, { head: aboutSeo(), path: '/la-testata' }, ...sections.map(s => ({ head: sectionSeo(s.slug), path: `/sezione/${s.slug}` })), ...articles.map(a => ({ head: articleSeo(a.slug), path: `/articolo/${a.slug}` }))];
  for (const { head, path } of pages) {
   expect(head.links).toEqual([{ rel: 'canonical', href: path }]);
   expect(head.meta.find(m => m.property === 'og:url')?.content).toBe(path);
  }
 });
 it('marks article pages as articles without claiming demo dates are real', () => {
  const head = articleSeo('olio-extravergine');
  expect(head.meta.find(m => m.property === 'og:type')?.content).toBe('article');
  const data = JSON.parse(head.scripts[0]?.children ?? '{}');
  expect(data['@type']).toBe('Article');
  expect(data['headline']).toBe('Extravergine. Ma quanto ne sappiamo davvero?');
  expect(data).not.toHaveProperty('datePublished');
  expect(data).not.toHaveProperty('dateModified');
 });
 it('prevents indexing missing pages without fake canonicals or schemas', () => {
  const head = articleSeo('inesistente');
  expect(head.meta.find(m => m.name === 'robots')?.content).toBe('noindex, follow');
  expect(head.links).toEqual([]);
  expect(head.scripts).toEqual([]);
 });
 it('limits archive structured data to its section', () => {
  const data = JSON.parse(sectionSeo('etichette').scripts[0]?.children ?? '{}');
  expect(data.mainEntity.itemListElement.map((item: { url: string }) => item.url)).toEqual(['/articolo/senza-zuccheri', '/articolo/origine-ingredienti']);
 });
 it('escapes closing script content in structured data', () => {
  expect(jsonLd({ name: '</script>' }).children).toBe('{"name":"\\u003c/script>"}');
 });
});
