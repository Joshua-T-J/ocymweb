/**
 * Where each generated JSON chunk lives. The build step writes to these paths and the pages read
 * from them, so both sides use the same functions and can never drift apart.
 */
export const DATA_URL_PREFIX = '/data/';

/** The key used for the "everything" list (all news, all photos). */
export const ALL = 'all';

export const newsPagePath = (key: string, page: number): string => `news-pages/${key}/${page}.json`;
export const postPath = (slug: string): string => `posts/${slug}.json`;
export const galleryPagePath = (key: string, page: number): string => `gallery/${key}/${page}.json`;
export const videosPagePath = (page: number): string => `videos/${page}.json`;
export const INDEX_PATH = 'index.json';

export const dataUrl = (path: string): string => `${DATA_URL_PREFIX}${path}`;
