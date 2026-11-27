import { Component, input } from '@angular/core';
import type { ContentImage } from '../../core/content/content.schema';
import { Icon } from '../icon/icon';
import { Picture } from '../picture/picture';

export type AvatarSize = 'sm' | 'md' | 'lg';

/** Portrait of a person: the uploaded photo, or a neutral silhouette until one is added. */
@Component({
  selector: 'app-avatar',
  imports: [Icon, Picture],
  host: {
    class: 'avatar',
    '[class.avatar--sm]': "size() === 'sm'",
    '[class.avatar--lg]': "size() === 'lg'",
  },
  templateUrl: './avatar.html',
})
export class Avatar {
  readonly photo = input<ContentImage | undefined>();
  readonly size = input<AvatarSize>('md');
}
