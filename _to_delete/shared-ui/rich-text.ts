import { Component, input } from '@angular/core';
import type { RichBlock, RichText } from '../../core/content/content.schema';

type Inline = Extract<RichBlock, { type: 'paragraph' }>['children'][number];

@Component({
  selector: 'app-rich-inline',
  template: `@for (node of nodes(); track $index) {
    @if (node.type === 'link') {
      <a
        [href]="node.href"
        [attr.target]="external(node.href) ? '_blank' : null"
        [attr.rel]="external(node.href) ? 'noopener noreferrer' : null"
        >{{ node.text }}</a
      >
    } @else {
      <span [class.is-bold]="node.bold" [class.is-italic]="node.italic">{{ node.text }}</span>
    }
  }`,
})
export class RichInline {
  readonly nodes = input.required<readonly Inline[]>();
  protected external(href: string): boolean {
    return href.startsWith('https://');
  }
}

/** Renders the closed rich-text AST. No innerHTML anywhere: every node is a template element. */
@Component({
  selector: 'app-rich-text',
  imports: [RichInline],
  host: { class: 'prose' },
  template: `
    @for (block of blocks(); track $index) {
      @switch (block.type) {
        @case ('paragraph') {
          <p [attr.lang]="block.lang ?? null">
            <app-rich-inline [nodes]="block.children" />
          </p>
        }
        @case ('heading') {
          @if (block.level === 2) {
            <h2><app-rich-inline [nodes]="block.children" /></h2>
          } @else {
            <h3><app-rich-inline [nodes]="block.children" /></h3>
          }
        }
        @case ('list') {
          @if (block.ordered) {
            <ol>
              @for (item of block.items; track $index) {
                <li><app-rich-inline [nodes]="item" /></li>
              }
            </ol>
          } @else {
            <ul>
              @for (item of block.items; track $index) {
                <li><app-rich-inline [nodes]="item" /></li>
              }
            </ul>
          }
        }
      }
    }
  `,
})
export class RichTextView {
  readonly blocks = input.required<RichText>();
}
