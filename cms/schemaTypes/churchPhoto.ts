import { defineField, defineType } from 'sanity';
import { imageWithAlt, orderField } from './fields';

export const churchPhoto = defineType({
  name: 'churchPhoto',
  title: 'Church photo',
  type: 'document',
  fields: [
    imageWithAlt('image', 'Photo'),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'subCaption', title: 'Second line (optional)', type: 'string' }),
    defineField({
      name: 'useInParallax',
      title: 'Use as the wide background band on the home page',
      description: 'Tick exactly one photo.',
      type: 'boolean',
      initialValue: false,
    }),
    orderField,
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'caption', subtitle: 'subCaption', media: 'image' } },
});
