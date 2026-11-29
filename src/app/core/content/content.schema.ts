import { z } from 'zod';
import { NEWS_CATEGORIES } from './news-categories';
import { NEWS_LANGUAGES } from './news-languages';

/**
 * Single source of truth for the content contract.
 *
 * Used by `scripts/fetch-content.ts` (build time) and by the unit tests. The browser bundle only
 * imports the inferred TYPES (`import type`), so zod itself is never shipped to visitors.
 */

const httpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith('https://'), {
    message: 'URL must start with https://',
  });

const safeHref = z.string().refine((value) => /^(https:\/\/|mailto:|tel:)/.test(value), {
  message: 'Links must use https:, mailto: or tel:',
});

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase letters, numbers and dashes');

/** Words used by list URLs (`/news/page/2`, `/news/category/events`); a post or album cannot take them. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set(['page', 'category', 'language']);
const contentSlug = slug.refine((value) => !RESERVED_SLUGS.has(value), {
  message: 'This web address is reserved; choose another',
});

/** Remote images must be https. Root-relative paths are allowed for files kept in `public/`. */
const imageUrl = z.union([
  httpsUrl,
  z.string().regex(/^\/(?!\/)[A-Za-z0-9._\/-]+$/, 'Use an https URL or a /path inside public/'),
]);

export const imageSchema = z.strictObject({
  url: imageUrl,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1),
  caption: z.string().optional(),
  lqip: z.string().optional(),
});

const inlineSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('text'),
    text: z.string(),
    bold: z.boolean().optional(),
    italic: z.boolean().optional(),
  }),
  z.strictObject({ type: z.literal('link'), href: safeHref, text: z.string() }),
]);

const blockSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('paragraph'),
    lang: z.enum(['en', 'ml']).optional(),
    children: z.array(inlineSchema),
  }),
  z.strictObject({
    type: z.literal('heading'),
    level: z.union([z.literal(2), z.literal(3)]),
    children: z.array(inlineSchema),
  }),
  z.strictObject({
    type: z.literal('list'),
    ordered: z.boolean(),
    items: z.array(z.array(inlineSchema)),
  }),
]);

export const richTextSchema = z.array(blockSchema);

const linkSchema = z.strictObject({ label: z.string().min(1), url: httpsUrl });

const internationalPhone = z
  .string()
  .regex(/^\+[0-9]{8,15}$/, 'Use international format, e.g. +918921233481');

export const siteSchema = z.strictObject({
  siteUrl: httpsUrl,
  unitName: z.string().min(1),
  tagline: z.string().min(1).max(160),
  churchName: z.string().min(1),
  addressLines: z.array(z.string().min(1)).min(1).max(6),
  phone: internationalPhone,
  mapUrl: httpsUrl,
  facebookUrl: httpsUrl,
  youtubeUrl: httpsUrl,
  youtubeLabel: z.string().min(1),
  footerLinks: z.array(linkSchema),
  resourceLinks: z.array(linkSchema),
  logo: imageSchema,
  defaultOgImage: imageSchema,
  creditLine: z.string().min(1),
  /** Other names people search for, e.g. "Pandithitta Palli Youth Movement". Used in structured data only. */
  alternateNames: z.array(z.string().min(1)).max(8).optional(),
});

export const homeSchema = z.strictObject({
  heroHeading: z.string().min(1),
  heroText: z.string().min(1),
  heroImage: imageSchema.optional(),
  aboutHeading: z.string().min(1),
  aboutBody: richTextSchema,
  youtubeHeading: z.string().min(1),
  youtubeText: z.string().min(1),
  guidanceIntro: z.string().min(1),
  seoTitle: z.string().min(1).max(70).optional(),
  seoDescription: z.string().min(1).max(160).optional(),
});

export const pillarSchema = z.strictObject({
  id: z.string().min(1),
  title: z.string().min(1),
  verse: z.string().min(1),
  reference: z.string().min(1),
  icon: imageSchema,
  order: z.number(),
});

export const leaderGroupSchema = z.enum(['patron', 'metropolitan', 'clergy', 'officer']);

export const leaderSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  tagline: z.string().optional(),
  group: leaderGroupSchema,
  photo: imageSchema.optional(),
  order: z.number(),
});

export const coordinatorGroupSchema = z.enum(['officer', 'member']);

/** A person on the unit committee. Contact details are optional because each person must consent. */
export const coordinatorSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  group: coordinatorGroupSchema,
  photo: imageSchema.optional(),
  phone: internationalPhone.optional(),
  email: z.email().optional(),
  order: z.number(),
});

export const albumSchema = z.strictObject({
  id: z.string().min(1),
  slug: contentSlug,
  title: z.string().min(1),
  description: z.string().optional(),
  order: z.number(),
  photos: z.array(imageSchema).min(1).max(1000),
});

export const newsCategorySchema = z.enum(NEWS_CATEGORIES);
export const newsLanguageSchema = z.enum(NEWS_LANGUAGES);

export const newsPostSchema = z.strictObject({
  id: z.string().min(1),
  slug: contentSlug,
  title: z.string().min(1).max(110),
  category: newsCategorySchema,
  /** One post is written in one language; a story in both languages is two posts. */
  language: newsLanguageSchema.default('en'),
  publishedAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  excerpt: z.string().min(1).max(200),
  cover: imageSchema,
  body: richTextSchema,
  /** Extra photos for this story; shown under the text on the news page. */
  gallery: z.array(imageSchema).max(60).optional(),
  externalVideoUrl: httpsUrl.optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
});

export const churchPhotoSchema = z.strictObject({
  id: z.string().min(1),
  image: imageSchema,
  caption: z.string().min(1),
  subCaption: z.string().optional(),
  order: z.number(),
  useInParallax: z.boolean(),
});

export const historySchema = z.strictObject({
  intro: z.string().min(1),
  parishHistory: richTextSchema,
  ocymHistory: richTextSchema,
});

export const videoSchema = z.strictObject({
  /** YouTube video ids are exactly 11 URL-safe characters. Validated so it can never inject into a URL. */
  id: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string().min(1).max(200),
  publishedAt: z.string().datetime({ offset: true }),
});

/** What the list pages need; the full body is only loaded on the detail page. */
export const newsSummarySchema = newsPostSchema.pick({
  id: true,
  slug: true,
  title: true,
  category: true,
  language: true,
  publishedAt: true,
  excerpt: true,
  cover: true,
});

export const albumSummarySchema = z.strictObject({
  id: z.string().min(1),
  slug: contentSlug,
  title: z.string().min(1),
  description: z.string().optional(),
  order: z.number(),
  photoCount: z.number().int().nonnegative(),
  cover: imageSchema,
});

/** Authoring snapshot: everything, as read from the CMS. Never shipped to the browser as-is. */
export const contentSnapshotSchema = z.strictObject({
  generatedAt: z.string().datetime({ offset: true }),
  site: siteSchema,
  home: homeSchema,
  pillars: z.array(pillarSchema).min(1),
  leaders: z.array(leaderSchema),
  coordinators: z.array(coordinatorSchema).default([]),
  albums: z.array(albumSchema),
  news: z.array(newsPostSchema),
  videos: z.array(videoSchema),
  churchPhotos: z.array(churchPhotoSchema),
  history: historySchema,
});

/** The small, always-needed part that is bundled with the app. Lists and bodies load on demand. */
export const coreContentSchema = z.strictObject({
  generatedAt: z.string().datetime({ offset: true }),
  site: siteSchema,
  home: homeSchema,
  pillars: z.array(pillarSchema).min(1),
  leaders: z.array(leaderSchema),
  coordinators: z.array(coordinatorSchema),
  churchPhotos: z.array(churchPhotoSchema),
  history: historySchema,
  albums: z.array(albumSummarySchema),
  latestNews: z.array(newsSummarySchema).max(6),
  latestVideos: z.array(videoSchema).max(6),
  highlights: z.array(imageSchema).max(8),
  totals: z.strictObject({
    news: z.number().int().nonnegative(),
    photos: z.number().int().nonnegative(),
    videos: z.number().int().nonnegative(),
  }),
});

/** Used by the prerender step and the sitemap; never fetched by visitors. */
export const siteIndexSchema = z.strictObject({
  generatedAt: z.string().datetime({ offset: true }),
  news: z.array(
    z.strictObject({
      slug: contentSlug,
      category: newsCategorySchema,
      language: newsLanguageSchema,
      updatedAt: z.string().datetime({ offset: true }),
    }),
  ),
  albums: z.array(z.strictObject({ slug: contentSlug, photoCount: z.number().int().positive() })),
  photoCount: z.number().int().nonnegative(),
  videoCount: z.number().int().nonnegative(),
});

export type ContentImage = z.infer<typeof imageSchema>;
export type RichText = z.infer<typeof richTextSchema>;
export type RichBlock = RichText[number];
export type SiteSettings = z.infer<typeof siteSchema>;
export type HomePage = z.infer<typeof homeSchema>;
export type Pillar = z.infer<typeof pillarSchema>;
export type Leader = z.infer<typeof leaderSchema>;
export type LeaderGroup = z.infer<typeof leaderGroupSchema>;
export type Album = z.infer<typeof albumSchema>;
export type NewsCategory = z.infer<typeof newsCategorySchema>;
export type NewsPost = z.infer<typeof newsPostSchema>;
export type ChurchPhoto = z.infer<typeof churchPhotoSchema>;
export type HistoryPage = z.infer<typeof historySchema>;
export type Video = z.infer<typeof videoSchema>;
export type NewsSummary = z.infer<typeof newsSummarySchema>;
export type AlbumSummary = z.infer<typeof albumSummarySchema>;
export type ContentSnapshot = z.infer<typeof contentSnapshotSchema>;
export type Coordinator = z.infer<typeof coordinatorSchema>;
export type CoordinatorGroup = z.infer<typeof coordinatorGroupSchema>;
export type CoreContent = z.infer<typeof coreContentSchema>;
export type SiteIndex = z.infer<typeof siteIndexSchema>;
