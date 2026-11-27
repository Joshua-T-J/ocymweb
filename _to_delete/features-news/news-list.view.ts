import { Component, computed, inject, signal } from '@angular/core';
import { NEWS_CATEGORIES } from '../../core/content/news-categories';
import type { NewsCategory } from '../../core/content/content.schema';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { NewsCard } from '../../shared/ui/news-card';
import { PageHero } from '../../shared/ui/page-hero';

@Component({
  selector: 'app-news-list-view',
  imports: [NewsCard, PageHero],
  template: `
    <app-page-hero
      eyebrow="News"
      heading="News and announcements"
      lead="Events, programmes and updates from the unit."
    />
    <section class="container section">
      <div class="chips" role="group" aria-label="Filter by category">
        <button
          type="button"
          class="chip"
          [attr.aria-pressed]="category() === null"
          (click)="category.set(null)"
        >
          All
        </button>
        @for (name of categories; track name) {
          <button
            type="button"
            class="chip"
            [attr.aria-pressed]="category() === name"
            (click)="category.set(name)"
          >
            {{ name }}
          </button>
        }
      </div>
      <div class="grid grid--3">
        @for (post of visible(); track post.id) {
          <app-news-card [post]="post" />
        } @empty {
          <p>No posts in this category yet.</p>
        }
      </div>
    </section>
  `,
})
export class NewsListView {
  private readonly store = inject(ContentStore);
  protected readonly categories = NEWS_CATEGORIES;
  protected readonly category = signal<NewsCategory | null>(null);
  protected readonly visible = computed(() => this.store.newsIn(this.category()));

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
