import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd, imageGalleryJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Lightbox } from '../../shared/lightbox/lightbox';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Picture } from '../../shared/picture/picture';

@Component({
  selector: 'app-gallery',
  imports: [RouterLink, Lightbox, PageHero, Picture],
  templateUrl: './gallery.html',
})
export class Gallery {
  private readonly store = inject(ContentStore);
  private readonly seo = inject(SeoService);
  private readonly lightbox = viewChild.required(Lightbox);

  readonly slug = input<string>();
  protected readonly albums = this.store.albums;
  protected readonly totalPhotos = this.store.totalPhotos;
  protected readonly album = computed(() => this.store.findAlbum(this.slug()));
  protected readonly groups = computed(() => {
    const selected = this.album();
    return selected ? [selected] : this.albums();
  });
  protected readonly photos = computed(() => this.groups().flatMap((group) => group.photos));
  protected readonly heading = computed(() => this.album()?.title ?? 'All photos');
  protected readonly count = computed(() => this.photos().length);

  constructor() {
    effect(() => {
      const site = this.store.site();
      const album = this.album();
      const path = album ? `/gallery/${album.slug}` : '/gallery';
      this.seo.update({
        title: album ? `${album.title} photos` : 'Photo gallery',
        description:
          album?.description ?? `Photos from services, festivals and events at ${site.churchName}.`,
        path,
        image: album?.photos[0],
        jsonLd: [
          ...(album ? [imageGalleryJsonLd(album, site)] : []),
          breadcrumbJsonLd(
            [
              { name: 'Home', path: '/' },
              { name: 'Gallery', path: '/gallery' },
              ...(album ? [{ name: album.title, path }] : []),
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
