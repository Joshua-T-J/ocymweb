import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Video } from '../../core/content/content.schema';
import { videosPagePath } from '../../core/content/data-paths';
import { ContentStore } from '../../core/content/content.store';
import { pagedList } from '../../core/content/paged-list';
import { clampPage } from '../../core/pagination/pagination';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Icon } from '../../shared/icon/icon';
import { PageHero } from '../../shared/page-hero/page-hero';
import { Pager } from '../../shared/pager/pager';
import { YoutubePlayer } from '../../shared/youtube-player/youtube-player';

@Component({
  selector: 'app-videos',
  imports: [DatePipe, RouterLink, Icon, PageHero, Pager, YoutubePlayer],
  templateUrl: './videos.html',
})
export class Videos {
  private readonly store = inject(ContentStore);
  protected readonly site = this.store.site;
  protected readonly total = computed(() => this.store.totals().videos);

  readonly page = input<string>();
  protected readonly pageNumber = computed(() => clampPage(this.page()));
  private readonly list = pagedList<Video>(() => videosPagePath(this.pageNumber()));
  protected readonly loading = this.list.loading;
  protected readonly missing = this.list.missing;
  protected readonly pageData = this.list.current;
  protected readonly videos = computed(() => this.pageData()?.items ?? []);

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const site = this.store.site();
      const page = this.pageNumber();
      seo.update({
        title: page > 1 ? `Videos, page ${page}` : 'Videos',
        description: `Services, programmes and events from ${site.unitName}, on video.`,
        path: page > 1 ? `/videos/page/${page}` : '/videos',
        jsonLd: [
          breadcrumbJsonLd(
            [
              { name: 'Home', path: '/' },
              { name: 'Videos', path: '/videos' },
            ],
            site,
          ),
        ],
      });
    });
  }
}
