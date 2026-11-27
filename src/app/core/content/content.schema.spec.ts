import seed from '../../../../content/content.seed.json';
import {
  contentSnapshotSchema,
  imageSchema,
  newsPostSchema,
  richTextSchema,
} from './content.schema';

describe('content schema', () => {
  it('accepts the offline seed', () => {
    expect(contentSnapshotSchema.safeParse(seed).success).toBe(true);
  });

  it('rejects non-https links in rich text', () => {
    const bad = [
      {
        type: 'paragraph',
        children: [{ type: 'link', href: 'javascript:alert(1)', text: 'x' }],
      },
    ];
    expect(richTextSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects unknown keys so CMS drift fails the build', () => {
    const post = { ...seed.news[0], surprise: true };
    expect(newsPostSchema.safeParse(post).success).toBe(false);
  });

  it('rejects an invalid slug', () => {
    const post = { ...seed.news[0], slug: 'Bad Slug!' };
    expect(newsPostSchema.safeParse(post).success).toBe(false);
  });

  it('accepts https and public/ paths for images but not other schemes', () => {
    const base = { width: 10, height: 10, alt: 'x' };
    expect(imageSchema.safeParse({ ...base, url: '/leaders/a.jpg' }).success).toBe(true);
    expect(imageSchema.safeParse({ ...base, url: 'https://a.test/a.jpg' }).success).toBe(true);
    expect(imageSchema.safeParse({ ...base, url: 'http://a.test/a.jpg' }).success).toBe(false);
    expect(imageSchema.safeParse({ ...base, url: 'javascript:alert(1)' }).success).toBe(false);
    expect(imageSchema.safeParse({ ...base, url: '//evil.test/a.jpg' }).success).toBe(false);
  });
});
