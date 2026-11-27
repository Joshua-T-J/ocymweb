import { defineField, defineType } from 'sanity';
import { richText } from './fields';

export const historyPage = defineType({
  name: 'historyPage',
  title: 'History page',
  type: 'document',
  fields: [
    defineField({
      name: 'intro',
      title: 'Introduction line',
      type: 'string',
      validation: (r) => r.required(),
    }),
    richText('parishHistory', 'Parish history (Malayalam paragraphs supported)'),
    richText('ocymHistory', 'OCYM history'),
  ],
  preview: { prepare: () => ({ title: 'History page' }) },
});
