import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd, newsArticleJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Icon } from '../../shared/ui/icon';
import { NewsCard } from '../../shared/ui/news-card';
import { PageHero } from '../../shared/ui/page-hero';
import { Picture } from '../../shared/ui/picture';
import { RichTextView } from '../../shared/ui/rich-text';

@Component({
  selector: 'app-news-detail-view',
  imports: [DatePipe, RouterLink, Icon, NewsCard, PageHero, Picture, RichTextView],
  template: `
    @if (post(); as p) {
      <app-page-hero [eyebrow]="p.category" [heading]="p.title" [lead]="p.excerpt" />
      <article class="container section article">
        <p class="meta">
          <app-icon name="calendar" />
          <time [attr.datetime]="p.publishedAt">{{
            p.publishedAt | date: 'd MMMM y' : '+0530'
          }}</time>
        </p>
        <app-picture [image]="p.cover" sizes="(min-width: 900px) 820px, 100vw" [priority]="true" />
        <app-rich-text [blocks]="p.body" />
        @if (p.externalVideoUrl) {
          <p>
            <a
              class="btn btn--ghost"
              [href]="p.externalVideoUrl"
              target="_blank"
              rel="noopener noreferrer"
              ><app-icon name="youtube" /> Watch the video</a
            >
          </p>
        }
        <p>
          <a routerLink="/news"><app-icon name="chevron-left" /> Back to all news</a>
        </p>
      </article>
      @if (related().length) {
        <section class="container section" aria-labelledby="more-h">
          <h2 id="more-h">More news</h2>
          <div class="grid grid--3">
            @for (r of related(); track r.id) {
              <app-news-card [post]="r" />
            }
          </div>
        </section>
      }
    } @else {
      <app-page-hero heading="News post not found" lead="It may have been moved or removed."
        ><a class="btn" routerLink="/news">All news</a></app-page-hero
      >
    }
  `,
})
export class NewsDetailView {
  private readonly store = inject(ContentStore);
  private readonly seo = inject(SeoService);
  readonly slug = input<string>();
  protected readonly post = computed(() => this.store.findNews(this.slug()));
  protected readonly related = computed(() => {
    const current = this.post();
    return current ? this.store.relatedTo(current.slug) : [];
  });

  constructor() {
    effect(() => {
      const post = this.post();
      const site = this.store.site();
      if (!post) {
        this.seo.update({
          title: 'News post not found',
          description: site.tagline,
          path: '/news',
          noindex: true,
        });
        return;
      }
      const path = `/news/${post.slug}`;
      this.seo.update({
        title: post.seoTitle ?? post.title,
        description: post.seoDescription ?? post.excerpt,
        path,
        image: post.cover,
        type: 'article',
        jsonLd: [
          newsArticleJsonLd(post, site),
          breadcrumbJsonLd(
            [
              { name: 'Home', path: '/' },
              { name: 'News', path: '/news' },
              { name: post.title, path },
            ],
            site,
          ),
        ],
      });
    });
  }
}
