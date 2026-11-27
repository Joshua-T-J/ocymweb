import { Component, input } from '@angular/core';

export type IconName =
  | 'menu'
  | 'close'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-right'
  | 'arrow-up'
  | 'phone'
  | 'pin'
  | 'facebook'
  | 'youtube'
  | 'play'
  | 'check'
  | 'calendar'
  | 'person';

/** Inline SVG icons: no icon font, no emoji, no extra requests. Decorative; the parent labels it. */
@Component({
  selector: 'app-icon',
  host: { 'aria-hidden': 'true', class: 'icon' },
  templateUrl: './icon.html',
})
export class Icon {
  readonly name = input.required<IconName>();
}
