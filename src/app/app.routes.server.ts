import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, type ServerRoute } from '@angular/ssr';
import { ContentStore } from './core/content/content.store';

async function loadedStore(): Promise<ContentStore> {
  const store = inject(ContentStore);
  await store.load();
  return store;
}

export const serverRoutes: ServerRoute[] = [
  {
    path: 'news/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () =>
      (await loadedStore()).news().map((post) => ({ slug: post.slug })),
  },
  {
    path: 'gallery/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () =>
      (await loadedStore()).albums().map((album) => ({ slug: album.slug })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];
