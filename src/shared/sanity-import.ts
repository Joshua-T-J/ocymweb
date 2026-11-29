import type {
  ContentImage,
  ContentSnapshot,
  RichBlock,
  RichText,
} from '../app/core/content/content.schema';

/**
 * Pure translation of the authoring snapshot into Sanity documents (the reverse of
 * `sanity-mapper.ts`). No network and no file access here, so it is fully unit-tested; the script in
 * `scripts/import-to-sanity.ts` does the uploading and writing.
 */

export type ImageAssetIds = ReadonlyMap<string, string>;

export interface SanityDocument {
  readonly _id: string;
  readonly _type: string;
  readonly [field: string]: unknown;
}

type Inline = Extract<RichBlock, { type: 'paragraph' }>['children'][number];

interface PortableSpan {
  readonly _key: string;
  readonly _type: 'span';
  readonly text: string;
  readonly marks: string[];
}

interface PortableBlock {
  readonly _key: string;
  readonly _type: 'block';
  readonly style: string;
  readonly children: PortableSpan[];
  readonly markDefs: { _key: string; _type: 'link'; href: string }[];
  readonly listItem?: 'bullet' | 'number';
  readonly level?: 1;
}

/** Turns inline text and links into spans, with link targets listed once in `markDefs`. */
function toSpans(inline: readonly Inline[], blockKey: string) {
  const markDefs: PortableBlock['markDefs'] = [];
  const children = inline.map((node, index): PortableSpan => {
    const key = `${blockKey}-s${index}`;
    if (node.type === 'link') {
      const linkKey = `${blockKey}-l${markDefs.length}`;
      markDefs.push({ _key: linkKey, _type: 'link', href: node.href });
      return { _key: key, _type: 'span', text: node.text, marks: [linkKey] };
    }
    const marks = [...(node.bold ? ['strong'] : []), ...(node.italic ? ['em'] : [])];
    return { _key: key, _type: 'span', text: node.text, marks };
  });
  return { children, markDefs };
}

export function richTextToPortableText(blocks: RichText, prefix: string): PortableBlock[] {
  return blocks.flatMap((block, blockIndex): PortableBlock[] => {
    const key = `${prefix}-b${blockIndex}`;
    switch (block.type) {
      case 'heading':
        return [
          {
            _key: key,
            _type: 'block',
            style: block.level === 2 ? 'h2' : 'h3',
            ...toSpans(block.children, key),
          },
        ];
      case 'paragraph':
        return [
          {
            _key: key,
            _type: 'block',
            style: block.lang === 'ml' ? 'malayalam' : 'normal',
            ...toSpans(block.children, key),
          },
        ];
      case 'list':
        return block.items.map((item, itemIndex) => {
          const itemKey = `${key}-i${itemIndex}`;
          return {
            _key: itemKey,
            _type: 'block' as const,
            style: 'normal',
            listItem: block.ordered ? ('number' as const) : ('bullet' as const),
            level: 1 as const,
            ...toSpans(item, itemKey),
          };
        });
    }
  });
}

/** Every distinct image path the import must upload, in a stable order. */
export function collectImageUrls(snapshot: ContentSnapshot): string[] {
  const images: (ContentImage | undefined)[] = [
    snapshot.site.logo,
    snapshot.site.defaultOgImage,
    snapshot.home.heroImage,
    ...snapshot.pillars.map((pillar) => pillar.icon),
    ...snapshot.leaders.map((leader) => leader.photo),
    ...snapshot.coordinators.map((person) => person.photo),
    ...snapshot.churchPhotos.map((photo) => photo.image),
    ...snapshot.albums.flatMap((album) => album.photos),
    ...snapshot.news.flatMap((post) => [post.cover, ...(post.gallery ?? [])]),
  ];
  return [...new Set(images.flatMap((image) => (image ? [image.url] : [])))];
}

const without = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

export class DocumentBuilder {
  constructor(private readonly assets: ImageAssetIds) {}

  private image(image: ContentImage, key?: string) {
    const ref = this.assets.get(image.url);
    if (!ref) {
      throw new Error(`No uploaded asset for ${image.url}`);
    }
    return without({
      ...(key ? { _key: key } : {}),
      _type: 'image',
      asset: { _type: 'reference', _ref: ref },
      alt: image.alt,
    });
  }

  private images(images: readonly ContentImage[], prefix: string) {
    return images.map((image, index) => ({
      ...this.image(image, `${prefix}-${index}`),
      ...(image.caption ? { caption: image.caption } : {}),
    }));
  }

  private links(links: readonly { label: string; url: string }[], prefix: string) {
    return links.map((link, index) => ({ _key: `${prefix}-${index}`, ...link }));
  }

  build(snapshot: ContentSnapshot, options: { includeSamples: boolean }): SanityDocument[] {
    const { site, home, history } = snapshot;
    const documents: SanityDocument[] = [
      {
        _id: 'siteSettings',
        _type: 'siteSettings',
        ...site,
        footerLinks: this.links(site.footerLinks, 'footer'),
        resourceLinks: this.links(site.resourceLinks, 'resource'),
        logo: this.image(site.logo),
        defaultOgImage: this.image(site.defaultOgImage),
      },
      {
        _id: 'homePage',
        _type: 'homePage',
        ...without({
          heroHeading: home.heroHeading,
          heroText: home.heroText,
          heroImage: home.heroImage ? this.image(home.heroImage) : undefined,
          aboutHeading: home.aboutHeading,
          youtubeHeading: home.youtubeHeading,
          youtubeText: home.youtubeText,
          guidanceIntro: home.guidanceIntro,
          seoTitle: home.seoTitle,
          seoDescription: home.seoDescription,
        }),
        aboutBody: richTextToPortableText(home.aboutBody, 'about'),
      },
      {
        _id: 'historyPage',
        _type: 'historyPage',
        intro: history.intro,
        parishHistory: richTextToPortableText(history.parishHistory, 'parish'),
        ocymHistory: richTextToPortableText(history.ocymHistory, 'ocym'),
      },
      ...snapshot.pillars.map(({ id, icon, ...pillar }) => ({
        _id: id,
        _type: 'pillar',
        ...pillar,
        icon: this.image(icon),
      })),
      ...snapshot.leaders.map(({ id, photo, ...leader }) => ({
        _id: id,
        _type: 'leader',
        ...leader,
        ...(photo ? { photo: this.image(photo) } : {}),
      })),
      ...snapshot.coordinators.map(({ id, photo, ...person }) => ({
        _id: id,
        _type: 'coordinator',
        ...person,
        ...(photo ? { photo: this.image(photo) } : {}),
      })),
      ...snapshot.churchPhotos.map(({ id, image, ...photo }) => ({
        _id: id,
        _type: 'churchPhoto',
        ...photo,
        image: this.image(image),
      })),
      ...snapshot.albums.map(({ id, slug, photos, ...album }) => ({
        _id: id,
        _type: 'album',
        ...album,
        slug: { _type: 'slug', current: slug },
        photos: this.images(photos, 'photo'),
      })),
      ...snapshot.news
        .filter((post) => options.includeSamples || !post.id.startsWith('sample-'))
        .map((post) => ({
          _id: post.id,
          _type: 'newsPost',
          ...without({
            title: post.title,
            category: post.category,
            language: post.language,
            publishedAt: post.publishedAt,
            excerpt: post.excerpt,
            externalVideoUrl: post.externalVideoUrl,
            seoTitle: post.seoTitle,
            seoDescription: post.seoDescription,
          }),
          slug: { _type: 'slug', current: post.slug },
          cover: this.image(post.cover),
          body: richTextToPortableText(post.body, 'body'),
          ...(post.gallery?.length ? { gallery: this.images(post.gallery, 'gallery') } : {}),
        })),
      ...snapshot.videos.map((video) => ({
        _id: `video-${video.id}`,
        _type: 'video',
        title: video.title,
        youtubeUrl: `https://www.youtube.com/watch?v=${video.id}`,
        publishedAt: video.publishedAt,
      })),
    ];
    return documents;
  }
}
