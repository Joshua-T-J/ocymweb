import type {
  Album,
  ChurchPhoto,
  ContentImage,
  Coordinator,
  CoordinatorGroup,
  Leader,
  LeaderGroup,
  NewsCategory,
  NewsPost,
} from './content.schema';

/** Pure helpers shared by the store and the unit tests. */

export function sortByOrder<T extends { order: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}

export function sortNewsNewestFirst(posts: readonly NewsPost[]): NewsPost[] {
  return [...posts].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function groupLeaders(leaders: readonly Leader[]): Record<LeaderGroup, Leader[]> {
  const groups: Record<LeaderGroup, Leader[]> = {
    patron: [],
    metropolitan: [],
    clergy: [],
    officer: [],
  };
  for (const leader of sortByOrder(leaders)) {
    groups[leader.group].push(leader);
  }
  return groups;
}

export function relatedNews<T extends { slug: string }>(
  posts: readonly T[],
  slug: string,
  count: number,
): T[] {
  return posts.filter((post) => post.slug !== slug).slice(0, count);
}

export function pickParallaxPhoto(photos: readonly ChurchPhoto[]): ChurchPhoto | undefined {
  return photos.find((photo) => photo.useInParallax) ?? photos[0];
}

export function parseNewsCategory(
  value: unknown,
  allowed: readonly NewsCategory[],
): NewsCategory | null {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as NewsCategory)
    : null;
}

/** Round-robin across albums so the home page shows variety, not eight shots of one event. */
export function highlightPhotos(albums: readonly Album[], count: number): ContentImage[] {
  const picked: ContentImage[] = [];
  for (let round = 0; picked.length < count; round++) {
    const before = picked.length;
    for (const album of albums) {
      const photo = album.photos[round];
      if (photo && picked.length < count) {
        picked.push(photo);
      }
    }
    if (picked.length === before) {
      break;
    }
  }
  return picked;
}

export function groupCoordinators(
  coordinators: readonly Coordinator[],
): Record<CoordinatorGroup, Coordinator[]> {
  const groups: Record<CoordinatorGroup, Coordinator[]> = { officer: [], member: [] };
  for (const coordinator of sortByOrder(coordinators)) {
    groups[coordinator.group].push(coordinator);
  }
  return groups;
}
