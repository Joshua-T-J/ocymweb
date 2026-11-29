import type { StructureResolver } from 'sanity/structure';

/** Documents that exist exactly once. Their document id equals their type name. */
export const SINGLETONS = [
  { type: 'siteSettings', title: 'Site settings' },
  { type: 'homePage', title: 'Home page text' },
  { type: 'historyPage', title: 'History page' },
] as const;

export const SINGLETON_TYPES: ReadonlySet<string> = new Set(SINGLETONS.map(({ type }) => type));

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      ...SINGLETONS.map(({ type, title }) =>
        S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type)),
      ),
      S.divider(),
      S.documentTypeListItem('newsPost').title('News'),
      S.documentTypeListItem('video').title('YouTube videos'),
      S.documentTypeListItem('album').title('Gallery albums'),
      S.documentTypeListItem('churchPhoto').title('Church photos (carousel)'),
      S.documentTypeListItem('leader').title('Spiritual leaders'),
      S.documentTypeListItem('coordinator').title('Unit coordinators (committee)'),
      S.documentTypeListItem('pillar').title('Welcome pillars'),
    ]);
