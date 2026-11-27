import { defineField, defineType } from 'sanity';
import { imageWithAlt, orderField } from './fields';

export const leader = defineType({
  name: 'leader',
  title: 'Spiritual leader',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'role',
      title: 'Role',
      description: 'Shown below the name.',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Label above the name',
      description: 'Example: Patron of OCYM',
      type: 'string',
    }),
    defineField({
      name: 'group',
      title: 'Where to show',
      type: 'string',
      options: {
        list: [
          { title: 'Patron (large card)', value: 'patron' },
          { title: 'Metropolitan', value: 'metropolitan' },
          { title: 'Clergy (Also guiding us)', value: 'clergy' },
          { title: 'Office bearer (Also guiding us)', value: 'officer' },
        ],
        layout: 'radio',
      },
      validation: (r) => r.required(),
    }),
    imageWithAlt('photo', 'Photo (a silhouette shows until one is uploaded)', false),
    orderField,
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
});
