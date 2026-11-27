import { buildRobots, buildSitemap } from './sitemap';

describe('sitemap', () => {
  it('builds absolute, escaped URLs with date-only lastmod', () => {
    const xml = buildSitemap('https://example.org/', [
      { path: '/', lastmod: '2026-05-01T10:00:00+05:30' },
      { path: '/news/a&b' },
    ]);
    expect(xml).toContain('<loc>https://example.org/</loc>');
    expect(xml).toContain('<lastmod>2026-05-01</lastmod>');
    expect(xml).toContain('https://example.org/news/a&amp;b');
  });

  it('points robots.txt at the sitemap', () => {
    expect(buildRobots('https://example.org')).toContain(
      'Sitemap: https://example.org/sitemap.xml',
    );
  });
});
