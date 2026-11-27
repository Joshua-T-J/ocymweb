import { Component, inject } from '@angular/core';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { PageHero } from '../../shared/ui/page-hero';
import { RichTextView } from '../../shared/ui/rich-text';

@Component({
  selector: 'app-history-view',
  imports: [PageHero, RichTextView],
  template: `
    <app-page-hero eyebrow="History" heading="Our history" [lead]="history().intro" />
    <section class="container section narrow" aria-labelledby="parish-h">
      <h2 id="parish-h">St Stephen's Orthodox Church, Pandithitta</h2>
      <app-rich-text [blocks]="history().parishHistory" />
    </section>
    <section class="container section narrow" aria-labelledby="ocym-h">
      <h2 id="ocym-h">The Orthodox Christian Youth Movement</h2>
      <app-rich-text [blocks]="history().ocymHistory" />
    </section>
  `,
})
export class HistoryView {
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
