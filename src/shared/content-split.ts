import type {
  ContentImage,
  ContentSnapshot,
  CoreContent,
  NewsSummary,
  SiteIndex,
} from '../app/core/content/content.schema';
import {
  highlightPhotos,
  sortByOrder,
  sortNewsNewestFirst,
} from '../app/core/content/content.selectors';
import { NEWS_CATEGORIES } from '../app/core/content/news-categories';
import { NEWS_LANGUAGES } from '../app/core/content/news-languages';
import {
  ALL,
  galleryPagePath,
  newsPagePath,
  postPath,
  videosPagePath,
} from '../app/core/content/data-paths';
import { categoryKey } from '../app/core/content/list-routes';
import { PAGE_SIZES, paginate } from '../app/core/pagination/pagination';

/**
 * Turns the full authoring snapshot into many small files: one small "core" bundled with the app,
 * and paged lists / single posts fetched on demand. A 1000-post site then costs a visitor the same
 * as a 10-post site: they only download the page they are looking at.
 */

export interface SplitResult {
  readonly core: CoreContent;
  readonly index: SiteIndex;
  /** Path relative to the data directory (always forward slashes) -> JSON-serialisable value. */
  readonly files: ReadonlyMap<string, unknown>;
}

export function toSummary(post: ContentSnapshot['news'][number]): NewsSummary {
  const { id, slug, title, category, language, publishedAt, excerpt, cover } = post;
  return { id, slug, title, category, language, publishedAt, excerpt, cover };
}

export function splitSnapshot(snapshot: ContentSnapshot): SplitResult {
  const files = new Map<string, unknown>();
  const news = sortNewsNewestFirst(snapshot.news);
  const summaries = news.map(toSummary);
  const albums = sortByOrder(snapshot.albums);
  const videos = [...snapshot.videos].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );

  // News: one paged list per language x category combination ("all" included).
  for (const language of [ALL, ...NEWS_LANGUAGES]) {
    for (const category of [ALL, ...NEWS_CATEGORIES]) {
      const items = summaries.filter(
        (item) =>
          (language === ALL || item.language === language) &&
          (category === ALL || item.category === category),
      );
      const categorySegment = category === ALL ? ALL : categoryKey(category);
      for (const page of paginate(items, PAGE_SIZES.news)) {
        files.set(newsPagePath(language, categorySegment, page.page), page);
      }
    }
  }
  for (const post of news) {
    files.set(postPath(post.slug), post);
  }

  // Gallery: every album paged, plus one paged "all photos" stream.
  const everyPhoto: ContentImage[] = albums.flatMap((album) => album.photos);
  for (const page of paginate(everyPhoto, PAGE_SIZES.gallery)) {
    files.set(galleryPagePath(ALL, page.page), page);
  }
  for (const album of albums) {
    for (const page of paginate(album.photos, PAGE_SIZES.gallery)) {
      files.set(galleryPagePath(album.slug, page.page), page);
    }
  }

  for (const page of paginate(videos, PAGE_SIZES.videos)) {
    files.set(videosPagePath(page.page), page);
  }

  const core: CoreContent = {
    generatedAt: snapshot.generatedAt,
    site: snapshot.site,
    home: snapshot.home,
    pillars: snapshot.pillars,
    leaders: snapshot.leaders,
    coordinators: snapshot.coordinators,
    churchPhotos: snapshot.churchPhotos,
    history: snapshot.history,
    albums: albums.map((album) => ({
      id: album.id,
      slug: album.slug,
      title: album.title,
      ...(album.description ? { description: album.description } : {}),
      order: album.order,
      photoCount: album.photos.length,
      cover: album.photos[0] as ContentImage,
    })),
    latestNews: summaries.slice(0, 6),
    latestVideos: videos.slice(0, 6),
    highlights: highlightPhotos(albums, 8),
    totals: { news: news.length, photos: everyPhoto.length, videos: videos.length },
  };

  const index: SiteIndex = {
    generatedAt: snapshot.generatedAt,
    news: news.map((post) => ({
      slug: post.slug,
      category: post.category,
      language: post.language,
      updatedAt: post.updatedAt,
    })),
    albums: albums.map((album) => ({ slug: album.slug, photoCount: album.photos.length })),
    photoCount: everyPhoto.length,
    videoCount: videos.length,
  };
  return { core, index, files };
}
