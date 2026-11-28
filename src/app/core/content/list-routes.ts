import { ALL } from './data-paths';
import type { SiteIndex } from './content.schema';
import { NEWS_CATEGORIES } from './news-categories';
import { NEWS_LANGUAGES, type NewsLanguage } from './news-languages';
import { PAGE_SIZES, pageCountFor } from '../pagination/pagination';

/** Route parameters of every list page that needs its own prerendered HTML. */
export type Params = Record<string, string>;

export const categoryKey = (category: string): string => category.toLowerCase();

/** Maps the `/news/category/:category` URL segment back to the category name, or null if unknown. */
export function categoryFromKey(key: string | undefined) {
  return NEWS_CATEGORIES.find((category) => categoryKey(category) === key) ?? null;
}

/** Maps the `/news/language/:language` URL segment to a language code, or null if unknown. */
export function languageFromKey(key: string | undefined): NewsLanguage | null {
  return NEWS_LANGUAGES.find((language) => language === key) ?? null;
}

/**
 * Router commands of page 1 of a news list. Either filter may be absent:
 * `/news`, `/news/category/events`, `/news/language/ml`, `/news/language/ml/category/events`.
 */
export function newsListCommands(language: NewsLanguage | null, category: string | null): string[] {
  return [
    '/news',
    ...(language ? ['language', language] : []),
    ...(category ? ['category', categoryKey(category)] : []),
  ];
}

const pagesFrom2 = (total: number, size: number): string[] =>
  Array.from({ length: Math.max(0, pageCountFor(total, size) - 1) }, (_, i) => String(i + 2));

interface NewsFilter {
  readonly language: NewsLanguage | typeof ALL;
  readonly category: string | typeof ALL;
  readonly count: number;
}

/** Every language x category combination (including "all"), with how many posts it holds. */
function newsFilters(index: SiteIndex): NewsFilter[] {
  const languages = [ALL, ...NEWS_LANGUAGES] as const;
  const categories = [ALL, ...NEWS_CATEGORIES] as const;
  return languages.flatMap((language) =>
    categories.map((category) => ({
      language,
      category,
      count: index.news.filter(
        (post) =>
          (language === ALL || post.language === language) &&
          (category === ALL || post.category === category),
      ).length,
    })),
  );
}

const only = (filters: NewsFilter[], language: boolean, category: boolean): NewsFilter[] =>
  filters.filter((f) => (f.language !== ALL) === language && (f.category !== ALL) === category);

const params = (f: NewsFilter, page?: string): Params => ({
  ...(f.language === ALL ? {} : { language: f.language }),
  ...(f.category === ALL ? {} : { category: categoryKey(f.category) }),
  ...(page ? { page } : {}),
});

const pageParams = (filters: NewsFilter[]): Params[] =>
  filters.flatMap((f) => pagesFrom2(f.count, PAGE_SIZES.news).map((page) => params(f, page)));

/** Page 1 of a filtered list is always built, even when empty, so filter links never 404. */
const firstPageParams = (filters: NewsFilter[]): Params[] => filters.map((f) => params(f));

export const newsPageParams = (index: SiteIndex): Params[] =>
  pageParams(only(newsFilters(index), false, false));
export const newsCategoryParams = (index: SiteIndex): Params[] =>
  firstPageParams(only(newsFilters(index), false, true));
export const newsCategoryPageParams = (index: SiteIndex): Params[] =>
  pageParams(only(newsFilters(index), false, true));
export const newsLanguageParams = (index: SiteIndex): Params[] =>
  firstPageParams(only(newsFilters(index), true, false));
export const newsLanguagePageParams = (index: SiteIndex): Params[] =>
  pageParams(only(newsFilters(index), true, false));
export const newsLanguageCategoryParams = (index: SiteIndex): Params[] =>
  firstPageParams(only(newsFilters(index), true, true));
export const newsLanguageCategoryPageParams = (index: SiteIndex): Params[] =>
  pageParams(only(newsFilters(index), true, true));

export const galleryPageParams = (index: SiteIndex): Params[] =>
  pagesFrom2(index.photoCount, PAGE_SIZES.gallery).map((page) => ({ page }));

export const albumPageParams = (index: SiteIndex): Params[] =>
  index.albums.flatMap((album) =>
    pagesFrom2(album.photoCount, PAGE_SIZES.gallery).map((page) => ({ slug: album.slug, page })),
  );

export const videoPageParams = (index: SiteIndex): Params[] =>
  pagesFrom2(index.videoCount, PAGE_SIZES.videos).map((page) => ({ page }));
