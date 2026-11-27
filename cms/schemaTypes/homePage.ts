import { defineField, defineType } from 'sanity';
import { richText } from './fields';

const text = (name: string, title: string) =>
  defineField({ name, title, type: 'string', validation: (r) => r.required() });

export const homePage = defineType({
  name: 'homePage',
  title: 'Home page text',
  type: 'document',
  fields: [
    text('heroHeading', 'Hero heading'),
    defineField({
      name: 'heroText',
      title: 'Hero text',
      type: 'text',
      rows: 3,
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero image (patron saint)',
      description: 'Portrait image shown beside the hero heading. Add alt text for screen readers.',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          validation: (r) => r.required(),
        }),
      ],
    }),
    text('aboutHeading', 'About heading'),
    richText('aboutBody', 'About text'),
    text('youtubeHeading', 'YouTube heading'),
    defineField({
      name: 'youtubeText',
      title: 'YouTube text',
      type: 'text',
      rows: 2,
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'guidanceIntro',
      title: 'Spiritual guidance introduction',
      type: 'text',
      rows: 2,
      validation: (r) => r.required(),
    }),
  ],
  preview: { prepare: () => ({ title: 'Home page text' }) },
});
