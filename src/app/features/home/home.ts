import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { churchJsonLd, websiteJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Avatar } from '../../shared/avatar/avatar';
import { Carousel } from '../../shared/carousel/carousel';
import { Icon } from '../../shared/icon/icon';
import { Lightbox } from '../../shared/lightbox/lightbox';
import { NewsCard } from '../../shared/news-card/news-card';
import { Picture } from '../../shared/picture/picture';
import { RichText } from '../../shared/rich-text/rich-text';
import { VideoSection } from '../../shared/video-section/video-section';
import { viewChild } from '@angular/core';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    Avatar,
    Carousel,
    Icon,
    Lightbox,
    NewsCard,
    Picture,
    RichText,
    VideoSection,
  ],
  templateUrl: './home.html',
})
export class Home {
  private readonly store = inject(ContentStore);
  private readonly lightbox = viewChild.required(Lightbox);
  protected readonly site = this.store.site;
  protected readonly home = this.store.home;
  protected readonly pillars = this.store.pillars;
  protected readonly leaders = this.store.leaders;
  protected readonly churchPhotos = this.store.churchPhotos;
  protected readonly parallax = this.store.parallaxPhoto;
  protected readonly highlights = this.store.highlights;
  protected readonly badgeText = 'PANDITHITTA \u00b7 KOLLAM DIOCESE \u00b7 OCYM \u00b7';
  protected readonly heroChurch = computed(() => this.parallax()?.image);
  /** The last word of the heading is highlighted; the rest reads as plain text. */
  protected readonly heroTitle = computed(() => {
    const words = this.home().heroHeading.trim().split(/\s+/);
    const accent = words.length > 1 ? (words.pop() ?? '') : '';
    return { lead: words.join(' '), accent };
  });
  protected readonly latest = computed(() => this.store.latestNews().slice(0, 3));
  protected readonly smallLeaders = computed(() => [
    ...this.leaders().officer,
    ...this.leaders().clergy,
  ]);

  constructor() {
    inject(SeoService).update({
      title: this.home().seoTitle ?? this.site().unitName,
      description: this.home().seoDescription ?? this.site().tagline,
      path: '/',
      jsonLd: [churchJsonLd(this.site()), websiteJsonLd(this.site())],
    });
  }

  protected openPhoto(index: number): void {
    this.lightbox().open(index);
  }
}
