import { absoluteUrl, breadcrumbJsonLd, churchJsonLd, websiteJsonLd } from './json-ld';
import { serialiseJsonLd } from './trusted-types';
import type { SiteSettings } from '../content/content.schema';

describe('json-ld', () => {
  it('joins URLs without double slashes', () => {
    expect(absoluteUrl('https://a.test/', '/news/x')).toBe('https://a.test/news/x');
    expect(absoluteUrl('https://a.test', '/')).toBe('https://a.test/');
  });

  it('keeps already absolute URLs and absolutises local ones', () => {
    expect(absoluteUrl('https://a.test', 'https://cdn.sanity.io/x.jpg')).toBe(
      'https://cdn.sanity.io/x.jpg',
    );
    expect(absoluteUrl('https://a.test', '/images/logo.png')).toBe(
      'https://a.test/images/logo.png',
    );
  });

  it('lists every search name, absolute images and map coordinates for the church', () => {
    const site = {
      siteUrl: 'https://a.test',
      unitName: 'St Stephen OCYM',
      churchName: 'St Stephen Church',
      alternateNames: ['Pandithitta Palli'],
      logo: { url: '/images/logo.png' },
      defaultOgImage: { url: '/images/og.jpg' },
      mapUrl: 'https://maps.test/place/@9.05,76.80,16z/data=!3d9.0541383!4d76.8053931',
      phone: '+911',
      facebookUrl: 'https://f.test',
      youtubeUrl: 'https://y.test',
    } as unknown as SiteSettings;
    const church = churchJsonLd(site) as Record<string, unknown>;
    expect(church['alternateName']).toEqual(['St Stephen OCYM', 'Pandithitta Palli']);
    expect(church['logo']).toBe('https://a.test/images/logo.png');
    expect(church['geo']).toEqual({
      '@type': 'GeoCoordinates',
      latitude: 9.0541383,
      longitude: 76.8053931,
    });
    expect((websiteJsonLd(site) as Record<string, unknown>)['alternateName']).toEqual([
      'Pandithitta Palli',
    ]);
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
