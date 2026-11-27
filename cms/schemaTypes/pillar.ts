import { defineField, defineType } from 'sanity';
import { imageWithAlt, orderField } from './fields';

export const pillar = defineType({
  name: 'pillar',
  title: 'Welcome pillar',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'verse',
      title: 'Verse',
      type: 'text',
      rows: 3,
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'reference',
      title: 'Reference',
      description: 'Example: Psalms 86:9',
      type: 'string',
      validation: (r) => r.required(),
    }),
    imageWithAlt('icon', 'Icon'),
    orderField,
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', subtitle: 'reference', media: 'icon' } },
});
