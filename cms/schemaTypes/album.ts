import { defineArrayMember, defineField, defineType } from 'sanity';
import { orderField, slugField } from './fields';

export const album = defineType({
  name: 'album',
  title: 'Gallery album',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    slugField,
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 2 }),
    orderField,
    defineField({
      name: 'photos',
      title: 'Photos',
      description: 'Drag to reorder. Each photo needs alt text.',
      type: 'array',
      options: { layout: 'grid' },
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alt text',
              type: 'string',
              validation: (r) => r.required().max(160),
            }),
            defineField({ name: 'caption', title: 'Caption', type: 'string' }),
          ],
        }),
      ],
      validation: (r) => r.required().min(1),
    }),
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', media: 'photos.0' } },
});
