import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import type { ContentImage } from '../../core/content/content.schema';
import { isOptimisableUrl } from '../../core/images/image-loader';

/** One place that decides how every content image is rendered (size hints, lazy loading, srcset). */
@Component({
  selector: 'app-picture',
  imports: [NgOptimizedImage],
  host: { class: 'picture' },
  template: `
    <img
      [ngSrc]="image().url"
      [width]="image().width"
      [height]="image().height"
      [alt]="image().alt"
      [sizes]="sizes()"
      [priority]="priority()"
      [disableOptimizedSrcset]="!optimisable()"
    />
  `,
})
export class Picture {
  readonly image = input.required<ContentImage>();
  readonly sizes = input('100vw');
  readonly priority = input(false);

  protected optimisable(): boolean {
    return isOptimisableUrl(this.image().url);
  }
}
