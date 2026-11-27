import { Component, inject } from '@angular/core';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { PageHero } from '../../shared/page-hero/page-hero';
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-history',
  imports: [RouterLink, Icon, PageHero, RichText],
  templateUrl: './history.html',
})
export class History {
  private readonly store = inject(ContentStore);
  protected readonly history = this.store.history;

  constructor() {
    const site = this.store.site();
    inject(SeoService).update({
      title: 'History',
      description: `The history of ${site.churchName} and the Orthodox Christian Youth Movement.`,
      path: '/history',
      jsonLd: [
        breadcrumbJsonLd(
          [
            { name: 'Home', path: '/' },
            { name: 'History', path: '/history' },
          ],
          site,
        ),
      ],
    });
  }
}
