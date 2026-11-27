import { Component, computed, input, signal } from '@angular/core';
import type { ChurchPhoto } from '../../core/content/content.schema';
import { Icon } from '../icon/icon';
import { Picture } from '../picture/picture';

/** Manual carousel (no autoplay, for accessibility). The projected content is the section heading. */
@Component({
  selector: 'app-carousel',
  imports: [Icon, Picture],
  host: {
    role: 'group',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'label()',
  },
  templateUrl: './carousel.html',
})
export class Carousel {
  readonly slides = input.required<readonly ChurchPhoto[]>();
  readonly label = input('Church photos');

  protected readonly index = signal(0);
  protected readonly current = computed(() => this.slides()[this.index()]);

  protected step(delta: number): void {
    const total = this.slides().length;
    this.index.update((value) => (value + delta + total) % total);
  }
}
