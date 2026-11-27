import { defineField, defineType } from 'sanity';
import { galleryPhoto, orderField, slugField } from './fields';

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
      description:
        'Drag to add many photos at once. Keep an album under 200 photos: make a new album per event (the site allows 1000, but small albums are easier to browse).',
      type: 'array',
      options: { layout: 'grid' },
      of: [galleryPhoto()],
      validation: (r) => [
        r.required().min(1).max(1000),
        r
          .custom((photos) =>
            (photos?.length ?? 0) > 200 ? 'Over 200 photos: consider splitting this album.' : true,
          )
          .warning(),
      ],
    }),
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', media: 'photos.0' } },
});
