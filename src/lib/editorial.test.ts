import { describe, expect, it } from 'vitest';
import { articles, searchArticles } from './editorial';

describe('Editorial search filters', () => {
 it('filters by section even without a query', () => {
  expect(searchArticles('', 'etichette').map(a => a.slug)).toEqual(['senza-zuccheri', 'origine-ingredienti']);
 });
 it('combines the query with the section filter', () => {
  expect(searchArticles('  ZUCCHERI  ', 'etichette').map(a => a.slug)).toEqual(['senza-zuccheri']);
  expect(searchArticles('zuccheri', 'inchieste')).toEqual([]);
 });
 it('sorts publication dates newest first across sections', () => {
  expect(searchArticles('').map(a => a.publishedAt)).toEqual(['2026-12-10', '2026-12-09', '2026-12-08', '2026-12-06', '2026-12-04', '2026-12-02']);
 });
 it('sorts publication dates oldest first within a section', () => {
  expect(searchArticles('', 'etichette', 'oldest').map(a => a.slug)).toEqual(['origine-ingredienti', 'senza-zuccheri']);
 });
 it('does not mutate the editorial ordering', () => {
  const original = articles.map(a => a.slug);
  searchArticles('', 'all', 'oldest');
  expect(articles.map(a => a.slug)).toEqual(original);
 });
});
