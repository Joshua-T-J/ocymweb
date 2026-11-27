import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd, newsArticleJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Icon } from '../../shared/icon/icon';
import { NewsCard } from '../../shared/news-card/news-card';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Picture } from '../../shared/picture/picture';
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-news-detail',
  imports: [DatePipe, RouterLink, Icon, NewsCard, PageHero, Picture, RichText],
  templateUrl: './news-detail.html',
})
export class NewsDetail {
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
