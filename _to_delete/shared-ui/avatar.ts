import { Component, input } from '@angular/core';
import type { ContentImage } from '../../core/content/content.schema';
import { Icon } from './icon';
import { Picture } from './picture';

/** Portrait of a person. Shows the uploaded photo, or a neutral silhouette until one is added. */
@Component({
  selector: 'app-avatar',
  imports: [Icon, Picture],
  host: { class: 'avatar' },
  template: `
    @if (photo(); as image) {
      <app-picture [image]="image" sizes="160px" />
    } @else {
      <app-icon name="person" />
    }
  `,
})
export class Avatar {
  readonly photo = input<ContentImage | undefined>();
}
