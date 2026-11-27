import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildRobots, buildSitemap, type SitemapEntry } from '../src/shared/sitemap';

import type { SiteIndex } from '../src/app/core/content/content.schema';
import { coreContentSchema, siteIndexSchema } from '../src/app/core/content/content.schema';

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(join(process.cwd(), 'src', 'content', name), 'utf8'));
const core = coreContentSchema.parse(readJson('content.json'));
const index: SiteIndex = siteIndexSchema.parse(readJson('site-index.json'));

const staticPaths = ['/', '/news', '/gallery', '/videos', '/history', '/contact'];
const entries: SitemapEntry[] = [
  ...staticPaths.map((path) => ({ path, lastmod: core.generatedAt })),
  ...index.news.map((post) => ({ path: `/news/${post.slug}`, lastmod: post.updatedAt })),
  ...index.albums.map((album) => ({ path: `/gallery/${album.slug}` })),
];

const out = join(process.cwd(), 'dist', 'ocymweb', 'browser');
if (!existsSync(out)) {
  console.error(`Build output not found at ${out}. Run ng build first.`);
  process.exit(1);
}
writeFileSync(join(out, 'sitemap.xml'), buildSitemap(core.site.siteUrl, entries));
writeFileSync(join(out, 'robots.txt'), buildRobots(core.site.siteUrl));
console.log(`Wrote sitemap.xml (${entries.length} URLs) and robots.txt.`);

// Vercel serves /404.html for unknown URLs; the prerendered not-found page lives at /404/index.html.
const notFoundPage = join(out, '404', 'index.html');
if (!existsSync(notFoundPage)) {
  console.error('Prerendered 404 page missing.');
  process.exit(1);
}
copyFileSync(notFoundPage, join(out, '404.html'));
console.log('Wrote 404.html.');
