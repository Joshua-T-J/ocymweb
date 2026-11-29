import { parseYoutubeId } from './youtube-url';
import { portableTextToRichText, type PtBlock } from './portable-text';

/** Maps the raw GROQ projection (see `SANITY_QUERY`) into the shape of `ContentSnapshot`. */

export const CORE_QUERY = /* groq */ `{
  "site": *[_type == "siteSettings"][0]{
    siteUrl, unitName, tagline, churchName, addressLines, phone, mapUrl, facebookUrl, youtubeUrl,
    youtubeLabel, footerLinks[]{label, url}, resourceLinks[]{label, url}, creditLine, alternateNames,
    "logo": logo{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height},
    "defaultOgImage": defaultOgImage{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "home": *[_type == "homePage"][0]{
    heroHeading, heroText, aboutHeading, aboutBody, youtubeHeading, youtubeText, guidanceIntro, seoTitle, seoDescription,
    "heroImage": heroImage{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "pillars": *[_type == "pillar"]{
    "id": _id, title, verse, reference, order,
    "icon": icon{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "coordinators": *[_type == "coordinator"]{
    "id": _id, name, role, group, phone, email, order,
    "photo": photo{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "leaders": *[_type == "leader"]{
    "id": _id, name, role, tagline, "group": group, order,
    "photo": photo{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "churchPhotos": *[_type == "churchPhoto"]{
    "id": _id, caption, subCaption, order, useInParallax,
    "image": image{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "history": *[_type == "historyPage"][0]{intro, parishHistory, ocymHistory}
}`;

/**
 * Large collections are fetched in slices ($from..$to), newest/first first, so a response never
 * approaches Sanity's size limit however many items the editors add.
 */
export const ALBUMS_QUERY = /* groq */ `*[_type == "album" && defined(slug.current)] | order(order asc, _id asc) [$from...$to]{
  "id": _id, "slug": slug.current, title, description, order,
  "photos": photos[]{alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip}
}`;

export const NEWS_QUERY = /* groq */ `*[_type == "newsPost" && defined(slug.current)] | order(publishedAt desc, _id asc) [$from...$to]{
  "id": _id, "slug": slug.current, title, category, "language": coalesce(language, "en"), publishedAt,
  "updatedAt": coalesce(_updatedAt, publishedAt),
  excerpt, body, externalVideoUrl, seoTitle, seoDescription,
  "cover": cover{alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip},
  "gallery": gallery[]{alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip}
}`;

export const VIDEOS_QUERY = /* groq */ `*[_type == "video"] | order(publishedAt desc, _id asc) [$from...$to]{
  "id": _id, title, "url": youtubeUrl, publishedAt
}`;

type Raw = Record<string, unknown>;

function dropNulls<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(dropNulls) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Raw)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => [k, dropNulls(v)]),
    ) as T;
  }
  return value;
}

const asList = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : []);
const asBlocks = (value: unknown): PtBlock[] => (Array.isArray(value) ? (value as PtBlock[]) : []);

export interface SanityRaw {
  readonly core: Raw;
  readonly albums: Raw[];
  readonly news: Raw[];
  readonly videos: Raw[];
}

/** Maps raw GROQ results into the shape of `ContentSnapshot` (validated afterwards by zod). */
export function mapSanityResult(raw: SanityRaw, generatedAt: string): unknown {
  const core = dropNulls(raw.core);
  const home = (core['home'] ?? {}) as Raw;
  const history = (core['history'] ?? {}) as Raw;
  return {
    generatedAt,
    site: core['site'],
    home: { ...home, aboutBody: portableTextToRichText(asBlocks(home['aboutBody'])) },
    pillars: core['pillars'],
    leaders: core['leaders'],
    coordinators: core['coordinators'] ?? [],
    churchPhotos: core['churchPhotos'],
    history: {
      ...history,
      parishHistory: portableTextToRichText(asBlocks(history['parishHistory'])),
      ocymHistory: portableTextToRichText(asBlocks(history['ocymHistory'])),
    },
    albums: asList(dropNulls(raw.albums)).map((album) => ({
      ...album,
      photos: asList(album['photos']),
    })),
    news: asList(dropNulls(raw.news)).map((post) => ({
      ...post,
      body: portableTextToRichText(asBlocks(post['body'])),
    })),
    videos: asList(dropNulls(raw.videos)).flatMap((video) => {
      const id = typeof video['url'] === 'string' ? parseYoutubeId(video['url']) : null;
      return id ? [{ id, title: video['title'], publishedAt: video['publishedAt'] }] : [];
    }),
  };
}
