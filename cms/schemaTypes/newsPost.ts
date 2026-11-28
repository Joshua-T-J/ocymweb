import { defineField, defineType } from 'sanity';
import { galleryPhoto, imageWithAlt, richText, slugField } from './fields';

/** Keep in sync with NEWS_CATEGORIES in src/app/core/content/news-categories.ts. */
const CATEGORIES = ['Events', 'Programmes', 'Announcements', 'Media'] as const;

export const newsPost = defineType({
  name: 'newsPost',
  title: 'News post',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (r) => r.required().max(110),
    }),
    slugField,
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      options: { list: [...CATEGORIES], layout: 'radio' },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'language',
      title: 'Language of this story',
      description:
        'Write each story in one language. For a story in both languages, create two separate stories.',
      type: 'string',
      options: {
        list: [
          { title: 'English', value: 'en' },
          { title: 'മലയാളം (Malayalam)', value: 'ml' },
        ],
        layout: 'radio',
      },
      initialValue: 'en',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published on',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Short summary',
      description: 'Shown on cards and in search results. Maximum 200 characters.',
      type: 'text',
      rows: 3,
      validation: (r) => r.required().max(200),
    }),
    imageWithAlt('cover', 'Cover image'),
    richText('body', 'Story'),
    defineField({
      name: 'gallery',
      title: 'More photos for this story (optional)',
      description: 'Shown under the story. Up to 60 photos; click to enlarge on the website.',
      type: 'array',
      options: { layout: 'grid' },
      of: [galleryPhoto()],
      validation: (r) => r.max(60),
    }),
    defineField({
      name: 'externalVideoUrl',
      title: 'YouTube link (optional)',
      type: 'url',
      validation: (r) => r.uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'seoTitle',
      title: 'Search title (optional)',
      type: 'string',
      validation: (r) => r.max(70),
    }),
    defineField({
      name: 'seoDescription',
      title: 'Search description (optional)',
      type: 'text',
      rows: 2,
      validation: (r) => r.max(160),
    }),
  ],
  orderings: [
    { title: 'Newest first', name: 'newest', by: [{ field: 'publishedAt', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', category: 'category', language: 'language', media: 'cover' },
    prepare: ({ title, category, language, media }) => ({
      title,
      subtitle: `${category} · ${language === 'ml' ? 'Malayalam' : 'English'}`,
      media,
    }),
  },
});
