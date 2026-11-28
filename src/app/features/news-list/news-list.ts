import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ALL, newsPagePath } from '../../core/content/data-paths';
import { ContentStore } from '../../core/content/content.store';
import type { NewsSummary } from '../../core/content/content.schema';
import { NEWS_CATEGORIES } from '../../core/content/news-categories';
import {
  categoryFromKey,
  categoryKey,
  languageFromKey,
  newsListCommands,
} from '../../core/content/list-routes';
import { NEWS_LANGUAGE_LABELS, NEWS_LANGUAGES } from '../../core/content/news-languages';
import { pagedList } from '../../core/content/paged-list';
import { clampPage } from '../../core/pagination/pagination';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Icon } from '../../shared/icon/icon';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Pager } from '../../shared/pager/pager';
import { Picture } from '../../shared/picture/picture';
import { VideoSection } from '../../shared/video-section/video-section';

@Component({
  selector: 'app-news-list',
  imports: [DatePipe, RouterLink, Icon, PageHero, Pager, Picture, VideoSection],
  templateUrl: './news-list.html',
})
export class NewsList {
  private readonly store = inject(ContentStore);
  protected readonly categories = NEWS_CATEGORIES;
  protected readonly languages = NEWS_LANGUAGES;
  protected readonly languageLabels = NEWS_LANGUAGE_LABELS;
  protected readonly commands = newsListCommands;
  protected readonly site = this.store.site;

  /** Bound from the URL (`/news/language/ml/category/events/page/3`); always untrusted text. */
  readonly language = input<string>();
  readonly category = input<string>();
  readonly page = input<string>();

  protected readonly activeLanguage = computed(() => languageFromKey(this.language()));
  protected readonly activeCategory = computed(() => categoryFromKey(this.category()));
  protected readonly unknownFilter = computed(
    () =>
      (this.language() !== undefined && this.activeLanguage() === null) ||
      (this.category() !== undefined && this.activeCategory() === null),
  );
  protected readonly pageNumber = computed(() => clampPage(this.page()));
  /** Router commands of page 1 of the current list; the pager appends `/page/N`. */
  protected readonly basePath = computed(() =>
    newsListCommands(this.activeLanguage(), this.activeCategory()),
  );

  private readonly list = pagedList<NewsSummary>(() => {
    if (this.unknownFilter()) {
      return undefined;
    }
    const category = this.activeCategory();
    return newsPagePath(
      this.activeLanguage() ?? ALL,
      category ? categoryKey(category) : ALL,
      this.pageNumber(),
    );
  });
  protected readonly loading = this.list.loading;
  protected readonly missing = computed(() => this.unknownFilter() || this.list.missing());
  protected readonly pageData = this.list.current;
  /** A valid filter with no stories (page 1 exists but is empty). */
  protected readonly empty = computed(
    () => !this.loading() && this.pageData() !== undefined && this.pageData()?.items.length === 0,
  );
  /** The first story of the first page is shown large; every other page is a plain list. */
  protected readonly featured = computed(() =>
    this.pageNumber() === 1 ? this.pageData()?.items[0] : undefined,
  );
  protected readonly rest = computed(() => {
    const items = this.pageData()?.items ?? [];
    return this.featured() ? items.slice(1) : items;
  });

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const site = this.store.site();
      const page = this.pageNumber();
      const category = this.activeCategory();
      const language = this.activeLanguage();
      const base = this.basePath().join('/').replace('//', '/');
      const label = [language ? NEWS_LANGUAGE_LABELS[language] : null, category]
        .filter(Boolean)
        .join(' ');
      seo.update({
        title: `${label ? `${label} news` : 'News'}${page > 1 ? `, page ${page}` : ''}`,
        description: `News, events and announcements from ${site.unitName}.`,
        path: page > 1 ? `${base}/page/${page}` : base,
        noindex: this.missing() || this.empty(),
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
    });
  }
}
