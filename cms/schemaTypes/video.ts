import { defineField, defineType } from 'sanity';
import { parseYoutubeId } from '../../src/shared/youtube-url';

export const video = defineType({
  name: 'video',
  title: 'Video',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (r) => r.required().max(110),
    }),
    defineField({
      name: 'youtubeUrl',
      title: 'YouTube link',
      description:
        'Paste the video address from YouTube (watch, youtu.be or Shorts links all work).',
      type: 'url',
      validation: (r) =>
        r
          .required()
          .custom((value) =>
            value && parseYoutubeId(value) ? true : 'This is not a valid YouTube video link.',
          ),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published on',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
  ],
  orderings: [
    { title: 'Newest first', name: 'newest', by: [{ field: 'publishedAt', direction: 'desc' }] },
  ],
  preview: { select: { title: 'title', subtitle: 'publishedAt' } },
});
