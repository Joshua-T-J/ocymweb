import { defineArrayMember, defineField, defineType } from 'sanity';
import { httpsUrl, imageWithAlt, linkList } from './fields';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    httpsUrl('siteUrl', 'Website address'),
    defineField({
      name: 'unitName',
      title: 'Unit name',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      description: 'Used as the default search-result description.',
      type: 'string',
      validation: (r) => r.required().max(160),
    }),
    defineField({
      name: 'alternateNames',
      title: 'Other names people search for',
      description:
        'For example "Pandithitta Palli Youth Movement". Helps Google connect these searches to the site. Add up to 8.',
      type: 'array',
      of: [defineArrayMember({ type: 'string', validation: (r) => r.required() })],
      validation: (r) => r.max(8),
    }),
    defineField({
      name: 'churchName',
      title: 'Church name',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'addressLines',
      title: 'Address lines',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      validation: (r) => r.required().min(1).max(6),
    }),
    defineField({
      name: 'phone',
      title: 'Phone (international format)',
      description: 'Example: +918921233481',
      type: 'string',
      validation: (r) =>
        r.required().regex(/^\+[0-9]{8,15}$/, 'Use international format, e.g. +918921233481'),
    }),
    httpsUrl('mapUrl', 'Google Maps link'),
    httpsUrl('facebookUrl', 'Facebook page'),
    httpsUrl('youtubeUrl', 'YouTube channel'),
    defineField({
      name: 'youtubeLabel',
      title: 'YouTube channel name',
      type: 'string',
      validation: (r) => r.required(),
    }),
    linkList('footerLinks', 'Footer links'),
    linkList('resourceLinks', 'Resource links'),
    imageWithAlt('logo', 'Logo'),
    imageWithAlt('defaultOgImage', 'Default share image'),
    defineField({
      name: 'creditLine',
      title: 'Credit line',
      type: 'string',
      validation: (r) => r.required(),
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});
