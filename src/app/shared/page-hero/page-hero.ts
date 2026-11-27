import { Component, input } from '@angular/core';

/** Gradient hero used at the top of every inner page; the transparent header sits over it. */
@Component({
  selector: 'app-page-hero',
  host: { class: 'top' },
  templateUrl: './page-hero.html',
})
export class PageHero {
  readonly eyebrow = input('');
  readonly heading = input.required<string>();
  readonly lead = input('');
}
