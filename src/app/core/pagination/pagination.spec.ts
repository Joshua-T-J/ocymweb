import { describe, expect, it } from 'vitest';
import { clampPage, pageCountFor, paginate, pagerItems } from './pagination';

describe('pagination', () => {
  it('always yields at least one page', () => {
    expect(paginate([], 12)).toEqual([{ page: 1, pageCount: 1, total: 0, items: [] }]);
    expect(pageCountFor(0, 12)).toBe(1);
  });

  it('splits 1000 items into pages of 12 without losing or duplicating any', () => {
    const items = Array.from({ length: 1000 }, (_, i) => i);
    const pages = paginate(items, 12);
    expect(pages).toHaveLength(84);
    expect(pages.at(-1)?.items).toHaveLength(4);
    expect(pages.flatMap((p) => p.items)).toEqual(items);
    expect(new Set(pages.map((p) => p.pageCount))).toEqual(new Set([84]));
  });

  it('clamps hostile page input', () => {
    expect(clampPage('abc')).toBe(1);
    expect(clampPage('-4')).toBe(1);
    expect(clampPage('2.5')).toBe(1);
    expect(clampPage(undefined)).toBe(1);
    expect(clampPage('9999', 84)).toBe(84);
    expect(clampPage('7', 84)).toBe(7);
  });

  it('builds a compact pager', () => {
    expect(pagerItems(1, 1)).toEqual([1]);
    expect(pagerItems(1, 5)).toEqual([1, 2, 'gap', 5]);
    expect(pagerItems(6, 40)).toEqual([1, 'gap', 5, 6, 7, 'gap', 40]);
    expect(pagerItems(3, 4)).toEqual([1, 2, 3, 4]);
  });
});
