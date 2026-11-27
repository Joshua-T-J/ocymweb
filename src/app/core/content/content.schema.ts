import { z } from 'zod';
import { NEWS_CATEGORIES } from './news-categories';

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

export const siteSchema = z.strictObject({
  siteUrl: httpsUrl,
  unitName: z.string().min(1),
  tagline: z.string().min(1).max(160),
  churchName: z.string().min(1),
  addressLines: z.array(z.string().min(1)).min(1).max(6),
  phone: z.string().regex(/^\+[0-9]{8,15}$/, 'Use international format, e.g. +918921233481'),
  mapUrl: httpsUrl,
  facebookUrl: httpsUrl,
  youtubeUrl: httpsUrl,
  youtubeLabel: z.string().min(1),
  footerLinks: z.array(linkSchema),
  resourceLinks: z.array(linkSchema),
  logo: imageSchema,
  defaultOgImage: imageSchema,
  creditLine: z.string().min(1),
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

export const albumSchema = z.strictObject({
  id: z.string().min(1),
  slug,
  title: z.string().min(1),
  description: z.string().optional(),
  order: z.number(),
  photos: z.array(imageSchema).min(1),
});

export const newsCategorySchema = z.enum(NEWS_CATEGORIES);

export const newsPostSchema = z.strictObject({
  id: z.string().min(1),
  slug,
  title: z.string().min(1).max(110),
  category: newsCategorySchema,
  publishedAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  excerpt: z.string().min(1).max(200),
  cover: imageSchema,
  body: richTextSchema,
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

export const latestVideoSchema = z.strictObject({
  /** YouTube video ids are exactly 11 URL-safe characters. Validated so it can never inject into a URL. */
  id: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string().min(1).max(200),
  publishedAt: z.string().datetime({ offset: true }),
});

export const contentSnapshotSchema = z.strictObject({
  generatedAt: z.string().datetime({ offset: true }),
  site: siteSchema,
  home: homeSchema,
  pillars: z.array(pillarSchema).min(1),
  leaders: z.array(leaderSchema),
  albums: z.array(albumSchema),
  news: z.array(newsPostSchema),
  churchPhotos: z.array(churchPhotoSchema),
  history: historySchema,
  latestVideos: z.array(latestVideoSchema).max(6).optional(),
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
export type LatestVideo = z.infer<typeof latestVideoSchema>;
export type ContentSnapshot = z.infer<typeof contentSnapshotSchema>;
