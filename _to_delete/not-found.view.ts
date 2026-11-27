import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { SeoService } from '../../core/seo/seo.service';
import { PageHero } from '../../shared/ui/page-hero';

@Component({
  selector: 'app-not-found-view',
  imports: [RouterLink, PageHero],
  template: `<app-page-hero
    eyebrow="404"
    heading="Page not found"
    lead="The page you are looking for does not exist or has moved."
    ><a class="btn" routerLink="/">Back to home</a></app-page-hero
  >`,
})
export class NotFoundView {
  constructor() {
    inject(SeoService).update({
      title: 'Page not found',
      description: inject(ContentStore).site().tagline,
      path: '/404',
      noindex: true,
    });
  }
}
