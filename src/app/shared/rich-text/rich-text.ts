import { Component, input } from '@angular/core';
import type { RichText as RichTextContent } from '../../core/content/content.schema';
import { RichInline } from '../rich-inline/rich-inline';

/** Renders the closed rich-text AST. No innerHTML anywhere: every node is a template element. */
@Component({
  selector: 'app-rich-text',
  imports: [RichInline],
  host: { class: 'prose' },
  templateUrl: './rich-text.html',
})
export class RichText {
  readonly blocks = input.required<RichTextContent>();
}
