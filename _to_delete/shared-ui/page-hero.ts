import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-hero',
  host: { class: 'hero' },
  template: `
    <div class="container hero__inner">
      @if (eyebrow()) {
        <p class="eyebrow">{{ eyebrow() }}</p>
      }
      <h1>{{ heading() }}</h1>
      @if (lead()) {
        <p class="lead">{{ lead() }}</p>
      }
      <div class="hero__actions"><ng-content /></div>
    </div>
  `,
})
export class PageHero {
  readonly eyebrow = input('');
  readonly heading = input.required<string>();
  readonly lead = input('');
}
