import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes';
import { SINGLETON_TYPES, structure } from './structure';

const projectId = process.env['SANITY_STUDIO_PROJECT_ID'];
if (!projectId) {
  throw new Error('Set SANITY_STUDIO_PROJECT_ID (see .env.example).');
}

export default defineConfig({
  name: 'ocym',
  title: 'OCYM Pandithitta',
  projectId,
  dataset: process.env['SANITY_STUDIO_DATASET'] ?? 'production',
  plugins: [structureTool({ structure })],
  schema: {
    types: schemaTypes,
    // Singletons are edited in place, never created from the "+" menu.
    templates: (templates) =>
      templates.filter(({ schemaType }) => !SINGLETON_TYPES.has(schemaType)),
  },
  document: {
    actions: (input, { schemaType }) =>
      SINGLETON_TYPES.has(schemaType)
        ? input.filter(
            ({ action }) => action !== 'delete' && action !== 'duplicate' && action !== 'unpublish',
          )
        : input,
  },
});
