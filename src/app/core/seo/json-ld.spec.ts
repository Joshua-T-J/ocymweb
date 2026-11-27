import { absoluteUrl, breadcrumbJsonLd } from './json-ld';
import { serialiseJsonLd } from './trusted-types';
import type { SiteSettings } from '../content/content.schema';

describe('json-ld', () => {
  it('joins URLs without double slashes', () => {
    expect(absoluteUrl('https://a.test/', '/news/x')).toBe('https://a.test/news/x');
    expect(absoluteUrl('https://a.test', '/')).toBe('https://a.test/');
  });

  it('numbers breadcrumb positions from 1', () => {
    const site = { siteUrl: 'https://a.test' } as SiteSettings;
    const result = breadcrumbJsonLd(
      [
        { name: 'Home', path: '/' },
        { name: 'News', path: '/news' },
      ],
      site,
    ) as {
      itemListElement: { position: number; item: string }[];
    };
    expect(result.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(result.itemListElement[1]?.item).toBe('https://a.test/news');
  });

  it('escapes < so JSON-LD can never close its script tag', () => {
    expect(serialiseJsonLd({ t: '</script><script>alert(1)' })).not.toContain('<');
  });
});
