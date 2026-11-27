import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ContentStore } from '../../core/content/content.store';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-site-footer',
  imports: [Icon],
  host: { class: 'site-footer' },
  templateUrl: './site-footer.html',
})
export class SiteFooter {
  private readonly document = inject(DOCUMENT);
  protected readonly site = inject(ContentStore).site;

  /** Scrolls to the top, honouring reduced motion, and moves focus to the page content. */
  protected backToTop(): void {
    const view = this.document.defaultView;
    const reduceMotion = view?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
    view?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    this.document.getElementById('main')?.focus({ preventScroll: true });
  }
}
