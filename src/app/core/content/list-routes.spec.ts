import type { SiteIndex } from './content.schema';
import {
  albumPageParams,
  categoryFromKey,
  galleryPageParams,
  newsCategoryPageParams,
  newsCategoryParams,
  newsPageParams,
  videoPageParams,
} from './list-routes';

const iso = '2026-01-01T00:00:00+05:30';
const index = (events: number, media: number): SiteIndex => ({
  generatedAt: iso,
  news: [
    ...Array.from({ length: events }, (_, i) => ({
      slug: `e-${i}`,
      category: 'Events' as const,
      updatedAt: iso,
    })),
    ...Array.from({ length: media }, (_, i) => ({
      slug: `m-${i}`,
      category: 'Media' as const,
      updatedAt: iso,
    })),
  ],
  albums: [{ slug: 'onam', photoCount: 50 }],
  photoCount: 50,
  videoCount: 20,
});

describe('list routes', () => {
  it('plans page 2 onwards only (page 1 is the base URL)', () => {
    expect(newsPageParams(index(10, 5))).toEqual([{ page: '2' }]);
    expect(newsPageParams(index(5, 5))).toEqual([]);
    expect(newsPageParams(index(600, 400))).toHaveLength(83);
  });

  it('plans only categories that have posts, and their deeper pages', () => {
    expect(newsCategoryParams(index(3, 0))).toEqual([{ category: 'events' }]);
    expect(newsCategoryPageParams(index(25, 3))).toEqual([
      { category: 'events', page: '2' },
      { category: 'events', page: '3' },
    ]);
  });

  it('plans gallery, album and video pages from counts', () => {
    expect(galleryPageParams(index(0, 0))).toEqual([{ page: '2' }, { page: '3' }]);
    expect(albumPageParams(index(0, 0))).toEqual([
      { slug: 'onam', page: '2' },
      { slug: 'onam', page: '3' },
    ]);
    expect(videoPageParams(index(0, 0))).toEqual([{ page: '2' }, { page: '3' }]);
  });

  it('maps URL keys back to categories and rejects unknown ones', () => {
    expect(categoryFromKey('events')).toBe('Events');
    expect(categoryFromKey('<script>')).toBeNull();
    expect(categoryFromKey(undefined)).toBeNull();
  });
});
