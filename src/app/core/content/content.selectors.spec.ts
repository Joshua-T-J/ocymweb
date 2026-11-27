import type { Album, Leader, NewsPost } from './content.schema';
import {
  highlightPhotos,
  albumCover,
  filterNews,
  groupLeaders,
  parseNewsCategory,
  relatedNews,
  sortNewsNewestFirst,
} from './content.selectors';

const image = { url: 'https://x.test/a.jpg', width: 10, height: 10, alt: 'a' };
const post = (slug: string, publishedAt: string, category: NewsPost['category'] = 'Events') =>
  ({ id: slug, slug, publishedAt, category }) as NewsPost;

describe('content selectors', () => {
  it('sorts news newest first without mutating the input', () => {
    const input = [post('a', '2026-01-01T00:00:00+05:30'), post('b', '2026-03-01T00:00:00+05:30')];
    expect(sortNewsNewestFirst(input).map((p) => p.slug)).toEqual(['b', 'a']);
    expect(input[0]?.slug).toBe('a');
  });

  it('filters by category and returns everything for null', () => {
    const input = [post('a', '2026-01-01T00:00:00Z'), post('b', '2026-01-02T00:00:00Z', 'Media')];
    expect(filterNews(input, 'Media').map((p) => p.slug)).toEqual(['b']);
    expect(filterNews(input, null)).toHaveLength(2);
  });

  it('excludes the current post from related news', () => {
    const input = [post('a', '2026-01-01T00:00:00Z'), post('b', '2026-01-02T00:00:00Z')];
    expect(relatedNews(input, 'a', 3).map((p) => p.slug)).toEqual(['b']);
  });

  it('groups leaders by group in order', () => {
    const leaders = [
      { id: '2', group: 'metropolitan', order: 2 },
      { id: '1', group: 'metropolitan', order: 1 },
      { id: '3', group: 'patron', order: 1 },
    ] as Leader[];
    const groups = groupLeaders(leaders);
    expect(groups.metropolitan.map((l) => l.id)).toEqual(['1', '2']);
    expect(groups.patron).toHaveLength(1);
    expect(groups.clergy).toEqual([]);
  });

  it('parses category query values safely', () => {
    expect(parseNewsCategory('Events', ['Events', 'Media'])).toBe('Events');
    expect(parseNewsCategory('<script>', ['Events', 'Media'])).toBeNull();
    expect(parseNewsCategory(42, ['Events'])).toBeNull();
  });

  it('throws for an album without photos', () => {
    expect(() => albumCover({ slug: 'x', photos: [] } as unknown as Album)).toThrow();
    expect(albumCover({ slug: 'x', photos: [image] } as unknown as Album)).toEqual(image);
  });

  it('picks highlights round-robin across albums and stops when photos run out', () => {
    const photo = (url: string) => ({ ...image, url });
    const albums = [
      { photos: [photo('a1'), photo('a2'), photo('a3')] },
      { photos: [photo('b1')] },
    ] as unknown as Album[];
    expect(highlightPhotos(albums, 3).map((p) => p.url)).toEqual(['a1', 'b1', 'a2']);
    expect(highlightPhotos(albums, 10)).toHaveLength(4);
    expect(highlightPhotos([], 8)).toEqual([]);
  });
});
