import { Component, input } from '@angular/core';
import type { RichBlock } from '../../core/content/content.schema';

type Inline = Extract<RichBlock, { type: 'paragraph' }>['children'][number];

/** Renders the inline nodes (text and links) of one rich-text block. */
@Component({
  selector: 'app-rich-inline',
  templateUrl: './rich-inline.html',
})
export class RichInline {
  readonly nodes = input.required<readonly Inline[]>();

  protected external(href: string): boolean {
    return href.startsWith('https://');
  }
}
