import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd, imageGalleryJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Lightbox } from '../../shared/ui/lightbox';
import { PageHero } from '../../shared/ui/page-hero';
import { Picture } from '../../shared/ui/picture';

@Component({
  selector: 'app-gallery-view',
  imports: [RouterLink, Lightbox, PageHero, Picture],
  template: `
    <app-page-hero
      eyebrow="Gallery"
      heading="Photo gallery"
      [lead]="totalPhotos() + ' photos from services, festivals and youth events.'"
    />
    <section class="container section">
      <nav class="chips" aria-label="Albums">
        <a class="chip" routerLink="/gallery" [attr.aria-current]="album() ? null : 'page'">All</a>
        @for (a of albums(); track a.id) {
          <a
            class="chip"
            [routerLink]="['/gallery', a.slug]"
            [attr.aria-current]="a.slug === slug() ? 'page' : null"
            >{{ a.title }}</a
          >
        }
      </nav>
      @for (group of groups(); track group.id) {
        <h2>{{ group.title }}</h2>
        <ul class="photo-grid plain-list">
          @for (photo of group.photos; track photo.url; let i = $index) {
            <li>
              <button
                type="button"
                class="photo-btn"
                (click)="openPhoto(group.id, i)"
                [attr.aria-label]="'View photo: ' + photo.alt"
              >
                <app-picture [image]="photo" sizes="(min-width: 900px) 280px, 50vw" />
              </button>
            </li>
          }
        </ul>
      }
    </section>
    <app-lightbox [photos]="lightboxPhotos()" />
  `,
})
export class GalleryView {
  private readonly store = inject(ContentStore);
  private readonly seo = inject(SeoService);
  private readonly lightbox = viewChild.required(Lightbox);
  private readonly activeAlbumId = signal<string | null>(null);

  readonly slug = input<string>();
  protected readonly albums = this.store.albums;
  protected readonly totalPhotos = this.store.totalPhotos;
  protected readonly album = computed(() => this.store.findAlbum(this.slug()));
  protected readonly groups = computed(() => {
    const selected = this.album();
    return selected ? [selected] : this.albums();
  });
  protected readonly lightboxPhotos = computed(
    () => this.groups().find((group) => group.id === this.activeAlbumId())?.photos ?? [],
  );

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

  protected openPhoto(albumId: string, index: number): void {
    this.activeAlbumId.set(albumId);
    this.lightbox().open(index);
  }
}
