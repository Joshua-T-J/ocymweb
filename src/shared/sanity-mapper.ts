import { portableTextToRichText, type PtBlock } from './portable-text';

/** Maps the raw GROQ projection (see `SANITY_QUERY`) into the shape of `ContentSnapshot`. */

export const SANITY_QUERY = /* groq */ `{
  "site": *[_type == "siteSettings"][0]{
    siteUrl, unitName, tagline, churchName, addressLines, phone, mapUrl, facebookUrl, youtubeUrl,
    youtubeLabel, footerLinks[]{label, url}, resourceLinks[]{label, url}, creditLine,
    "logo": logo{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height},
    "defaultOgImage": defaultOgImage{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "home": *[_type == "homePage"][0]{
    heroHeading, heroText, aboutHeading, aboutBody, youtubeHeading, youtubeText, guidanceIntro,
    "heroImage": heroImage{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "pillars": *[_type == "pillar"]{
    "id": _id, title, verse, reference, order,
    "icon": icon{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "leaders": *[_type == "leader"]{
    "id": _id, name, role, tagline, "group": group, order,
    "photo": photo{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "albums": *[_type == "album"]{
    "id": _id, "slug": slug.current, title, description, order,
    "photos": photos[]{alt, caption, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip}
  },
  "news": *[_type == "newsPost" && defined(slug.current)]{
    "id": _id, "slug": slug.current, title, category, publishedAt, "updatedAt": coalesce(_updatedAt, publishedAt),
    excerpt, body, externalVideoUrl, seoTitle, seoDescription,
    "cover": cover{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip}
  },
  "churchPhotos": *[_type == "churchPhoto"]{
    "id": _id, caption, subCaption, order, useInParallax,
    "image": image{alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}
  },
  "history": *[_type == "historyPage"][0]{intro, parishHistory, ocymHistory}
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

export function mapSanityResult(raw: Raw, generatedAt: string): unknown {
  const cleaned = dropNulls(raw);
  const home = (cleaned['home'] ?? {}) as Raw;
  const history = (cleaned['history'] ?? {}) as Raw;
  return {
    generatedAt,
    site: cleaned['site'],
    home: {
      ...home,
      aboutBody: portableTextToRichText(asBlocks(home['aboutBody'])),
    },
    pillars: cleaned['pillars'],
    leaders: cleaned['leaders'],
    albums: asList(cleaned['albums']),
    news: asList(cleaned['news']).map((post) => ({
      ...post,
      body: portableTextToRichText(asBlocks(post['body'])),
    })),
    churchPhotos: cleaned['churchPhotos'],
    history: {
      ...history,
      parishHistory: portableTextToRichText(asBlocks(history['parishHistory'])),
      ocymHistory: portableTextToRichText(asBlocks(history['ocymHistory'])),
    },
  };
}
