import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ContentImage } from '../../core/content/content.schema';
import { ALL, galleryPagePath } from '../../core/content/data-paths';
import { ContentStore } from '../../core/content/content.store';
import { pagedList } from '../../core/content/paged-list';
import { clampPage } from '../../core/pagination/pagination';
import { breadcrumbJsonLd, imageGalleryJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Lightbox } from '../../shared/lightbox/lightbox';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Pager } from '../../shared/pager/pager';
import { Picture } from '../../shared/picture/picture';

@Component({
  selector: 'app-gallery',
  imports: [RouterLink, Lightbox, PageHero, Pager, Picture],
  templateUrl: './gallery.html',
})
export class Gallery {
  private readonly store = inject(ContentStore);
  private readonly seo = inject(SeoService);
  private readonly lightbox = viewChild.required(Lightbox);

  /** Route params (`/gallery/:slug/page/:page`); both are treated as untrusted text. */
  readonly slug = input<string>();
  readonly page = input<string>();

  protected readonly albums = this.store.albums;
  protected readonly totalPhotos = computed(() => this.store.totals().photos);
  protected readonly album = computed(() => this.store.findAlbum(this.slug()));
  protected readonly unknownAlbum = computed(() => this.slug() !== undefined && !this.album());
  protected readonly pageNumber = computed(() => clampPage(this.page()));
  protected readonly basePath = computed(() => {
    const album = this.album();
    return album ? ['/gallery', album.slug] : ['/gallery'];
  });

  private readonly list = pagedList<ContentImage>(() =>
    this.unknownAlbum() ? undefined : galleryPagePath(this.album()?.slug ?? ALL, this.pageNumber()),
  );
  protected readonly loading = this.list.loading;
  protected readonly missing = computed(() => this.unknownAlbum() || this.list.missing());
  protected readonly pageData = this.list.current;
  protected readonly photos = computed(() => this.pageData()?.items ?? []);
  protected readonly heading = computed(() => this.album()?.title ?? 'All photos');
  protected readonly count = computed(() => this.album()?.photoCount ?? this.totalPhotos());

  constructor() {
    effect(() => {
      const site = this.store.site();
      const album = this.album();
      const page = this.pageNumber();
      const base = album ? `/gallery/${album.slug}` : '/gallery';
      const path = page > 1 ? `${base}/page/${page}` : base;
      this.seo.update({
        title: `${album ? `${album.title} photos` : 'Photo gallery'}${page > 1 ? `, page ${page}` : ''}`,
        description:
          album?.description ?? `Photos from services, festivals and events at ${site.churchName}.`,
        path,
        image: album?.cover,
        noindex: this.unknownAlbum(),
        jsonLd: [
          ...(album ? [imageGalleryJsonLd(album, this.photos(), site)] : []),
          breadcrumbJsonLd(
            [
              { name: 'Home', path: '/' },
              { name: 'Gallery', path: '/gallery' },
              ...(album ? [{ name: album.title, path: base }] : []),
            ],
            site,
          ),
        ],
      });
    });
  }

  protected openPhoto(index: number): void {
    this.lightbox().open(index);
  }
}
