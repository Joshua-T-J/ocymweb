/** Page sizes shared by the build step (which writes the chunks) and the pages (which request them). */
export const PAGE_SIZES = { news: 12, gallery: 24, videos: 9 } as const;

export interface Page<T> {
  readonly page: number;
  readonly pageCount: number;
  readonly total: number;
  readonly items: readonly T[];
}

export function pageCountFor(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** Always returns at least one (possibly empty) page so a client request can never 404. */
export function paginate<T>(items: readonly T[], size: number): Page<T>[] {
  const pageCount = pageCountFor(items.length, size);
  return Array.from({ length: pageCount }, (_, index) => ({
    page: index + 1,
    pageCount,
    total: items.length,
    items: items.slice(index * size, (index + 1) * size),
  }));
}

/** Coerces untrusted route input (`?page=abc`, `-3`, `9999`) into a valid page number. */
export function clampPage(value: unknown, pageCount = Number.POSITIVE_INFINITY): number {
  const parsed = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN;
  if (!Number.isInteger(parsed) || parsed < 1) {
    return 1;
  }
  return Math.min(parsed, pageCount);
}

export type PagerItem = number | 'gap';

/** 1 … 4 5 [6] 7 8 … 40: first, last, and a window around the current page. */
export function pagerItems(current: number, total: number, window = 1): PagerItem[] {
  const keep = new Set<number>([1, total]);
  for (let page = current - window; page <= current + window; page++) {
    if (page >= 1 && page <= total) {
      keep.add(page);
    }
  }
  const sorted = [...keep].sort((a, b) => a - b);
  const items: PagerItem[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) {
      items.push('gap');
    }
    items.push(page);
  });
  return items;
}
