import { Component, computed, input, signal } from '@angular/core';
import type { ChurchPhoto } from '../../core/content/content.schema';
import { Icon } from './icon';
import { Picture } from './picture';

/** Manual carousel: no autoplay (accessibility), buttons and dots, only one slide visible at a time. */
@Component({
  selector: 'app-carousel',
  imports: [Icon, Picture],
  host: {
    class: 'carousel',
    role: 'group',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <div class="carousel__stage" aria-live="polite">
      @for (slide of slides(); track slide.id; let i = $index) {
        <figure
          class="carousel__slide"
          [class.is-active]="i === index()"
          [attr.aria-hidden]="i === index() ? null : 'true'"
          role="group"
          aria-roledescription="slide"
          [attr.aria-label]="i + 1 + ' of ' + slides().length"
        >
          <app-picture [image]="slide.image" sizes="(min-width: 1000px) 960px, 100vw" />
          <figcaption>
            <strong>{{ slide.caption }}</strong>
            @if (slide.subCaption) {
              <span>{{ slide.subCaption }}</span>
            }
          </figcaption>
        </figure>
      }
    </div>
    @if (slides().length > 1) {
      <div class="carousel__controls">
        <button type="button" class="icon-btn" (click)="step(-1)" aria-label="Previous photo">
          <app-icon name="chevron-left" />
        </button>
        <div class="carousel__dots">
          @for (slide of slides(); track slide.id; let i = $index) {
            <button
              type="button"
              class="dot"
              [class.is-active]="i === index()"
              [attr.aria-current]="i === index() ? 'true' : null"
              (click)="index.set(i)"
              [attr.aria-label]="'Show photo ' + (i + 1)"
            ></button>
          }
        </div>
        <button type="button" class="icon-btn" (click)="step(1)" aria-label="Next photo">
          <app-icon name="chevron-right" />
        </button>
      </div>
    }
  `,
})
export class Carousel {
  readonly slides = input.required<readonly ChurchPhoto[]>();
  readonly label = input('Church photos');
  protected readonly index = signal(0);
  protected readonly count = computed(() => this.slides().length);

  protected step(delta: number): void {
    const total = this.count();
    this.index.update((current) => (current + delta + total) % total);
  }
}
