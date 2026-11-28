import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PrerenderFallback, RenderMode, type ServerRoute } from '@angular/ssr';
import type { SiteIndex } from './core/content/content.schema';
import {
  albumPageParams,
  galleryPageParams,
  newsCategoryPageParams,
  newsCategoryParams,
  newsLanguageCategoryPageParams,
  newsLanguageCategoryParams,
  newsLanguagePageParams,
  newsLanguageParams,
  newsPageParams,
  type Params,
  videoPageParams,
} from './core/content/list-routes';

/**
 * Parameters come from the small index written by `scripts/fetch-content.ts`, not from the app's
 * content store, so prerendering never has to load every post into memory.
 */
async function readIndex(): Promise<SiteIndex> {
  const file = join(process.cwd(), 'src', 'content', 'site-index.json');
  return JSON.parse(await readFile(file, 'utf8')) as SiteIndex;
}

const prerender = (path: string, params: (index: SiteIndex) => Params[]): ServerRoute => ({
  path,
  renderMode: RenderMode.Prerender,
  fallback: PrerenderFallback.None,
  getPrerenderParams: async () => params(await readIndex()),
});

export const serverRoutes: ServerRoute[] = [
  prerender('news/page/:page', newsPageParams),
  prerender('news/category/:category', newsCategoryParams),
  prerender('news/category/:category/page/:page', newsCategoryPageParams),
  prerender('news/language/:language', newsLanguageParams),
  prerender('news/language/:language/page/:page', newsLanguagePageParams),
  prerender('news/language/:language/category/:category', newsLanguageCategoryParams),
  prerender(
    'news/language/:language/category/:category/page/:page',
    newsLanguageCategoryPageParams,
  ),
  prerender('news/:slug', (index) => index.news.map(({ slug }) => ({ slug }))),
  prerender('gallery/page/:page', galleryPageParams),
  prerender('gallery/:slug', (index) => index.albums.map(({ slug }) => ({ slug }))),
  prerender('gallery/:slug/page/:page', albumPageParams),
  prerender('videos/page/:page', videoPageParams),
  { path: '**', renderMode: RenderMode.Prerender },
];
