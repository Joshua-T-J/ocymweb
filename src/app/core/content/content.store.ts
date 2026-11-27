import { computed, inject, Service, signal } from '@angular/core';
import type { ContentSnapshot } from './content.schema';
import { ContentSource } from './content-source';
import {
  filterNews,
  groupLeaders,
  highlightPhotos,
  pickParallaxPhoto,
  relatedNews,
  sortByOrder,
  sortNewsNewestFirst,
} from './content.selectors';
import type { NewsCategory } from './content.schema';

/**
 * Holds the validated site content as read-only signals.
 * Components never reshape raw data themselves; they use these selectors.
 */
@Service()
export class ContentStore {
  private readonly source = inject(ContentSource);
  private readonly state = signal<ContentSnapshot | null>(null);
  private pending: Promise<void> | null = null;

  /** Idempotent. Safe to call from the app initializer and from prerender route params. */
  load(): Promise<void> {
    this.pending ??= this.source.load().then((snapshot) => this.state.set(snapshot));
    return this.pending;
  }

  private readonly snapshot = computed(() => {
    const value = this.state();
    if (!value) {
      throw new Error('Content has not been loaded yet');
    }
    return value;
  });

  readonly site = computed(() => this.snapshot().site);
  readonly home = computed(() => this.snapshot().home);
  readonly history = computed(() => this.snapshot().history);
  readonly latestVideos = computed(() => this.snapshot().latestVideos ?? []);
  readonly pillars = computed(() => sortByOrder(this.snapshot().pillars));
  readonly leaders = computed(() => groupLeaders(this.snapshot().leaders));
  readonly albums = computed(() => sortByOrder(this.snapshot().albums));
  readonly news = computed(() => sortNewsNewestFirst(this.snapshot().news));
  readonly churchPhotos = computed(() => sortByOrder(this.snapshot().churchPhotos));
  readonly parallaxPhoto = computed(() => pickParallaxPhoto(this.churchPhotos()));
  readonly highlights = computed(() => highlightPhotos(this.albums(), 8));
  readonly totalPhotos = computed(() =>
    this.albums().reduce((total, album) => total + album.photos.length, 0),
  );

  newsIn(category: NewsCategory | null) {
    return filterNews(this.news(), category);
  }

  findNews(slug: string | undefined) {
    return this.news().find((post) => post.slug === slug);
  }

  findAlbum(slug: string | undefined) {
    return this.albums().find((album) => album.slug === slug);
  }

  relatedTo(slug: string, count = 3) {
    return relatedNews(this.news(), slug, count);
  }
}
