import { TestBed } from '@angular/core/testing';
import type { RichText as RichTextContent } from '../../core/content/content.schema';
import { RichText } from './rich-text';

describe('RichText', () => {
  it('renders text as text, never as markup', async () => {
    const blocks: RichTextContent = [
      { type: 'paragraph', children: [{ type: 'text', text: '<img src=x onerror=alert(1)>' }] },
      {
        type: 'paragraph',
        lang: 'ml',
        children: [{ type: 'link', href: 'https://a.test', text: 'go' }],
      },
    ];
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('blocks', blocks);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(el.querySelector('p[lang="ml"]')).not.toBeNull();
    const link = el.querySelector('a');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.getAttribute('target')).toBe('_blank');
  });
});
