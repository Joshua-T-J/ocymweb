import type { SiteIndex } from './content.schema';
import { NEWS_CATEGORIES } from './news-categories';
import { PAGE_SIZES, pageCountFor } from '../pagination/pagination';

/** Route parameters of every list page that needs its own prerendered HTML (page 2 onwards). */
export type Params = Record<string, string>;

export const categoryKey = (category: string): string => category.toLowerCase();

/** Maps the `/news/category/:category` URL segment back to the category name, or null if unknown. */
export function categoryFromKey(key: string | undefined) {
  return NEWS_CATEGORIES.find((category) => categoryKey(category) === key) ?? null;
}

const pagesFrom2 = (total: number, size: number): string[] =>
  Array.from({ length: Math.max(0, pageCountFor(total, size) - 1) }, (_, i) => String(i + 2));

const newsCounts = (index: SiteIndex): Map<string, number> => {
  const counts = new Map<string, number>(NEWS_CATEGORIES.map((c) => [categoryKey(c), 0]));
  for (const post of index.news) {
    const key = categoryKey(post.category);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
};

export const newsPageParams = (index: SiteIndex): Params[] =>
  pagesFrom2(index.news.length, PAGE_SIZES.news).map((page) => ({ page }));

export const newsCategoryParams = (index: SiteIndex): Params[] =>
  [...newsCounts(index)].filter(([, count]) => count > 0).map(([category]) => ({ category }));

export const newsCategoryPageParams = (index: SiteIndex): Params[] =>
  [...newsCounts(index)].flatMap(([category, count]) =>
    pagesFrom2(count, PAGE_SIZES.news).map((page) => ({ category, page })),
  );

export const galleryPageParams = (index: SiteIndex): Params[] =>
  pagesFrom2(index.photoCount, PAGE_SIZES.gallery).map((page) => ({ page }));

export const albumPageParams = (index: SiteIndex): Params[] =>
  index.albums.flatMap((album) =>
    pagesFrom2(album.photoCount, PAGE_SIZES.gallery).map((page) => ({ slug: album.slug, page })),
  );

export const videoPageParams = (index: SiteIndex): Params[] =>
  pagesFrom2(index.videoCount, PAGE_SIZES.videos).map((page) => ({ page }));
