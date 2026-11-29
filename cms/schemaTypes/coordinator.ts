import { defineField, defineType } from 'sanity';
import { imageWithAlt, orderField } from './fields';

export const coordinator = defineType({
  name: 'coordinator',
  title: 'Unit coordinator',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'role',
      title: 'Role',
      description:
        'Example: President (Vicar), Vice President, Secretary, Treasurer, Committee member.',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'group',
      title: 'Where to show',
      type: 'string',
      options: {
        list: [
          { title: 'Office bearer (large card)', value: 'officer' },
          { title: 'Committee member (small card)', value: 'member' },
        ],
        layout: 'radio',
      },
      initialValue: 'member',
      validation: (r) => r.required(),
    }),
    imageWithAlt('photo', 'Photo (a silhouette shows until one is uploaded)', false),
    defineField({
      name: 'phone',
      title: 'Phone (optional)',
      description:
        "International format, for example +918921233481. Shown on the public website: add it only with the person's written consent.",
      type: 'string',
      validation: (r) =>
        r.custom((value) =>
          !value || /^\+[0-9]{8,15}$/.test(value)
            ? true
            : 'Use international format, e.g. +918921233481',
        ),
    }),
    defineField({
      name: 'email',
      title: 'Email (optional)',
      description: "Shown on the public website: add it only with the person's written consent.",
      type: 'string',
      validation: (r) => r.email(),
    }),
    orderField,
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
});
