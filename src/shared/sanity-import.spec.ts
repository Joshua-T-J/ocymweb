import seed from '../../content/content.seed.json';
import { contentSnapshotSchema, type RichText } from '../app/core/content/content.schema';
import { portableTextToRichText } from './portable-text';
import { collectImageUrls, DocumentBuilder, richTextToPortableText } from './sanity-import';

const snapshot = contentSnapshotSchema.parse(seed);
const assets = new Map(collectImageUrls(snapshot).map((url) => [url, `image-${url}`]));

describe('richTextToPortableText', () => {
  const rich: RichText = [
    { type: 'heading', level: 2, children: [{ type: 'text', text: 'Title' }] },
    {
      type: 'paragraph',
      children: [
        { type: 'text', text: 'Plain ' },
        { type: 'text', text: 'bold', bold: true, italic: true },
        { type: 'link', href: 'https://example.org', text: ' link' },
      ],
    },
    { type: 'paragraph', lang: 'ml', children: [{ type: 'text', text: 'മലയാളം' }] },
    {
      type: 'list',
      ordered: true,
      items: [[{ type: 'text', text: 'one' }], [{ type: 'text', text: 'two' }]],
    },
  ];

  it('round-trips through the mapper used when the site reads Sanity', () => {
    expect(portableTextToRichText(richTextToPortableText(rich, 'x'))).toEqual(rich);
  });

  it('gives every block and span a unique key, as Sanity requires', () => {
    const keys = richTextToPortableText(rich, 'x').flatMap((block) => [
      block._key,
      ...block.children.map((span) => span._key),
    ]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('DocumentBuilder', () => {
  it('builds the singletons with the ids the Studio uses', () => {
    const ids = new DocumentBuilder(assets)
      .build(snapshot, { includeSamples: true })
      .map((doc) => doc._id);
    expect(ids).toEqual(expect.arrayContaining(['siteSettings', 'homePage', 'historyPage']));
  });

  it('skips sample posts unless asked', () => {
    const count = (includeSamples: boolean) =>
      new DocumentBuilder(assets)
        .build(snapshot, { includeSamples })
        .filter((doc) => doc._type === 'newsPost').length;
    expect(count(true) - count(false)).toBe(
      snapshot.news.filter((post) => post.id.startsWith('sample-')).length,
    );
  });

  it('references uploaded assets and keeps array items keyed', () => {
    const album = new DocumentBuilder(assets)
      .build(snapshot, { includeSamples: false })
      .find((doc) => doc._type === 'album') as unknown as {
      photos: { _key: string; asset: unknown }[];
    };
    expect(album.photos[0]?.asset).toEqual({
      _type: 'reference',
      _ref: expect.stringContaining('image-'),
    });
    expect(new Set(album.photos.map((photo) => photo._key)).size).toBe(album.photos.length);
  });

  it('fails loudly when an image was not uploaded', () => {
    expect(() => new DocumentBuilder(new Map()).build(snapshot, { includeSamples: false })).toThrow(
      /No uploaded asset/,
    );
  });
});
