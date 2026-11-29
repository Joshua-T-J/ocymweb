import {
  contentSnapshotSchema,
  coreContentSchema,
  siteIndexSchema,
} from '../app/core/content/content.schema';
import seed from '../../content/content.seed.json';
import { splitSnapshot } from './content-split';

const base = contentSnapshotSchema.parse(seed);
const image = { url: 'https://cdn.sanity.io/a.jpg', width: 800, height: 600, alt: 'photo' };

function bigSnapshot(posts: number, photos: number) {
  const template = base.news[0]!;
  const news = Array.from({ length: posts }, (_, i) => ({
    ...template,
    id: `p${i}`,
    slug: `post-${i}`,
    category: (['Events', 'Programmes', 'Announcements', 'Media'] as const)[i % 4]!,
    language: i % 5 === 0 ? ('ml' as const) : ('en' as const),
    publishedAt: new Date(Date.UTC(2020, 0, 1) + i * 86_400_000).toISOString(),
    updatedAt: new Date(Date.UTC(2020, 0, 1) + i * 86_400_000).toISOString(),
  }));
  const albums = [
    { id: 'a1', slug: 'one', title: 'One', order: 1, photos: Array(photos).fill(image) },
    { id: 'a2', slug: 'two', title: 'Two', order: 2, photos: [image] },
  ];
  return contentSnapshotSchema.parse({ ...base, news, albums });
}

describe('splitSnapshot', () => {
  it('ships the coordinators in the core so the contact page needs no extra request', () => {
    const { core } = splitSnapshot(base);
    expect(base.coordinators.length).toBeGreaterThan(0);
    expect(core.coordinators).toEqual(base.coordinators);
  });

  it('produces a valid, small core and a valid site index', () => {
    const { core, index } = splitSnapshot(bigSnapshot(1000, 900));
    expect(coreContentSchema.safeParse(core).success).toBe(true);
    expect(siteIndexSchema.safeParse(index).success).toBe(true);
    expect(core.totals).toEqual({ news: 1000, photos: 901, videos: 0 });
    expect(core.latestNews).toHaveLength(6);
    expect(JSON.stringify(core).length).toBeLessThan(60_000);
  });

  it('covers every post exactly once per list and writes one file per post', () => {
    const { files } = splitSnapshot(bigSnapshot(1000, 10));
    const allPages = [...files.keys()].filter((k) => k.startsWith('news-pages/all/all/'));
    expect(allPages).toHaveLength(84);
    const slugs = allPages.flatMap((k) =>
      (files.get(k) as { items: { slug: string }[] }).items.map((i) => i.slug),
    );
    expect(new Set(slugs).size).toBe(1000);
    expect([...files.keys()].filter((k) => k.startsWith('posts/'))).toHaveLength(1000);
  });

  it('writes a list per language and per language and category', () => {
    const { files } = splitSnapshot(bigSnapshot(100, 10));
    const total = (key: string) => (files.get(key) as { total: number }).total;
    expect(total('news-pages/ml/all/1.json')).toBe(20);
    expect(total('news-pages/en/all/1.json')).toBe(80);
    expect(files.has('news-pages/ml/events/1.json')).toBe(true);
    const ml = files.get('news-pages/ml/all/1.json') as { items: { language: string }[] };
    expect(ml.items.every((item) => item.language === 'ml')).toBe(true);
  });

  it('lists newest news first and keeps list items free of the body', () => {
    const { files } = splitSnapshot(bigSnapshot(30, 10));
    const first = files.get('news-pages/all/all/1.json') as { items: Record<string, unknown>[] };
    expect(first.items[0]?.['slug']).toBe('post-29');
    expect(first.items[0]).not.toHaveProperty('body');
  });

  it('pages the gallery per album and for all photos', () => {
    const { files } = splitSnapshot(bigSnapshot(3, 100));
    expect([...files.keys()].filter((k) => k.startsWith('gallery/one/'))).toHaveLength(5);
    expect([...files.keys()].filter((k) => k.startsWith('gallery/all/'))).toHaveLength(5);
    expect(files.has('gallery/two/1.json')).toBe(true);
  });

  it('still writes page 1 of empty lists so a request can never 404', () => {
    const { files } = splitSnapshot({ ...base, news: [], videos: [] });
    expect(files.get('videos/1.json')).toEqual({ page: 1, pageCount: 1, total: 0, items: [] });
    expect(files.has('news-pages/all/events/1.json')).toBe(true);
    expect(files.has('news-pages/ml/media/1.json')).toBe(true);
  });
});
