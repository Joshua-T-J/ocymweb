import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { SeoService } from '../../core/seo/seo.service';
import { PageHero } from '../../shared/page-hero/page-hero';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, PageHero],
  templateUrl: './not-found.html',
})
export class NotFound {
  constructor() {
    inject(SeoService).update({
      title: 'Page not found',
      description: inject(ContentStore).site().tagline,
      path: '/404',
      noindex: true,
    });
  }
}
