import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { categoryKey } from '../../core/content/list-routes';
import { NEWS_LANGUAGE_LABELS } from '../../core/content/news-languages';
import { dataUrl, postPath } from '../../core/content/data-paths';
import type { NewsPost } from '../../core/content/content.schema';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd, newsArticleJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Icon } from '../../shared/icon/icon';
import { Lightbox } from '../../shared/lightbox/lightbox';
import { NewsCard } from '../../shared/news-card/news-card';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Picture } from '../../shared/picture/picture';
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-news-detail',
  imports: [DatePipe, RouterLink, Icon, Lightbox, NewsCard, PageHero, Picture, RichText],
  templateUrl: './news-detail.html',
})
export class NewsDetail {
  private readonly store = inject(ContentStore);
  private readonly seo = inject(SeoService);
  private readonly lightbox = viewChild(Lightbox);

  readonly slug = input<string>();
  private readonly resource = httpResource<NewsPost>(() => {
    const slug = this.slug();
    return slug ? dataUrl(postPath(slug)) : undefined;
  });

  protected readonly post = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly notFound = computed(
    () => this.resource.error() !== undefined && !this.resource.isLoading(),
  );
  protected readonly categoryKey = categoryKey;
  protected readonly languageLabel = computed(() => {
    const post = this.post();
    return post ? NEWS_LANGUAGE_LABELS[post.language] : '';
  });
  protected readonly gallery = computed(() => this.post()?.gallery ?? []);
  protected readonly related = computed(() => {
    const current = this.slug();
    return current ? this.store.relatedTo(current) : [];
  });

  constructor() {
    effect(() => {
      const post = this.post();
      const site = this.store.site();
      if (!post) {
        if (this.notFound()) {
          this.seo.update({
            title: 'News post not found',
            description: site.tagline,
            path: '/news',
            noindex: true,
          });
        }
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
              { name: post.category, path: `/news/category/${categoryKey(post.category)}` },
              { name: post.title, path },
            ],
            site,
          ),
        ],
      });
    });
  }

  protected openPhoto(index: number): void {
    this.lightbox()?.open(index);
  }
}
