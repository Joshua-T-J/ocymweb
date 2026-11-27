import { Component, computed, inject, signal } from '@angular/core';
import { NEWS_CATEGORIES } from '../../core/content/news-categories';
import type { NewsCategory } from '../../core/content/content.schema';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { Picture } from '../../shared/picture/picture';
import { VideoSection } from '../../shared/video-section/video-section';
import { PageHero } from '../../shared/page-hero/page-hero';

@Component({
  selector: 'app-news-list',
  imports: [DatePipe, RouterLink, Icon, PageHero, Picture, VideoSection],
  templateUrl: './news-list.html',
})
export class NewsList {
  private readonly store = inject(ContentStore);
  protected readonly categories = NEWS_CATEGORIES;
  protected readonly site = this.store.site;
  protected readonly category = signal<NewsCategory | null>(null);
  private readonly filtered = computed(() => this.store.newsIn(this.category()));
  protected readonly featured = computed(() => this.filtered()[0]);
  protected readonly rest = computed(() => this.filtered().slice(1));

  constructor() {
    const site = this.store.site();
    inject(SeoService).update({
      title: 'News',
      description: `News, events and announcements from ${site.unitName}.`,
      path: '/news',
      jsonLd: [
        breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'News', path: '/news' },
          ],
          site,
        ),
      ],
    });
  }
}
