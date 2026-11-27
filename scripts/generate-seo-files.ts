import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentSnapshotSchema } from '../src/app/core/content/content.schema';
import { buildRobots, buildSitemap, type SitemapEntry } from '../src/shared/sitemap';

const contentFile = existsSync(join(process.cwd(), 'src', 'content', 'content.json'))
  ? join(process.cwd(), 'src', 'content', 'content.json')
  : join(process.cwd(), 'content', 'content.seed.json');
const content = contentSnapshotSchema.parse(JSON.parse(readFileSync(contentFile, 'utf8')));

const staticPaths = ['/', '/news', '/gallery', '/history', '/contact'];
const entries: SitemapEntry[] = [
  ...staticPaths.map((path) => ({ path, lastmod: content.generatedAt })),
  ...content.news.map((post) => ({
    path: `/news/${post.slug}`,
    lastmod: post.updatedAt,
  })),
  ...content.albums.map((album) => ({ path: `/gallery/${album.slug}` })),
];

const out = join(process.cwd(), 'dist', 'ocymweb', 'browser');
if (!existsSync(out)) {
  console.error(`Build output not found at ${out}. Run ng build first.`);
  process.exit(1);
}
writeFileSync(join(out, 'sitemap.xml'), buildSitemap(content.site.siteUrl, entries));
writeFileSync(join(out, 'robots.txt'), buildRobots(content.site.siteUrl));
console.log(`Wrote sitemap.xml (${entries.length} URLs) and robots.txt.`);

// Vercel serves /404.html for unknown URLs; the prerendered not-found page lives at /404/index.html.
const notFoundPage = join(out, '404', 'index.html');
if (!existsSync(notFoundPage)) {
  console.error('Prerendered 404 page missing.');
  process.exit(1);
}
copyFileSync(notFoundPage, join(out, '404.html'));
console.log('Wrote 404.html.');
