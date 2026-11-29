import { computed, inject, Service, signal } from '@angular/core';
import type { CoreContent } from './content.schema';
import { ContentSource } from './content-source';
import {
  groupCoordinators,
  groupLeaders,
  pickParallaxPhoto,
  relatedNews,
  sortByOrder,
} from './content.selectors';

/**
 * Holds the small "core" content (site settings, home, leaders, album list, latest items) as
 * read-only signals. Long lists (news, photos, videos) are not here: pages request them one
 * page at a time, so the site stays fast with thousands of items.
 */
@Service()
export class ContentStore {
  private readonly source = inject(ContentSource);
  private readonly state = signal<CoreContent | null>(null);
  private pending: Promise<void> | null = null;

  /** Idempotent. Safe to call from the app initializer and from prerender route params. */
  load(): Promise<void> {
    this.pending ??= this.source.load().then((core) => this.state.set(core));
    return this.pending;
  }

  private readonly core = computed(() => {
    const value = this.state();
    if (!value) {
      throw new Error('Content has not been loaded yet');
    }
    return value;
  });

  readonly site = computed(() => this.core().site);
  readonly home = computed(() => this.core().home);
  readonly history = computed(() => this.core().history);
  readonly totals = computed(() => this.core().totals);
  readonly latestVideos = computed(() => this.core().latestVideos);
  readonly latestNews = computed(() => this.core().latestNews);
  readonly highlights = computed(() => this.core().highlights);
  readonly pillars = computed(() => sortByOrder(this.core().pillars));
  readonly leaders = computed(() => groupLeaders(this.core().leaders));
  readonly coordinators = computed(() => groupCoordinators(this.core().coordinators));
  readonly albums = computed(() => sortByOrder(this.core().albums));
  readonly churchPhotos = computed(() => sortByOrder(this.core().churchPhotos));
  readonly parallaxPhoto = computed(() => pickParallaxPhoto(this.churchPhotos()));

  findAlbum(slug: string | undefined) {
    return this.albums().find((album) => album.slug === slug);
  }

  relatedTo(slug: string, count = 3) {
    return relatedNews(this.latestNews(), slug, count);
  }
}
