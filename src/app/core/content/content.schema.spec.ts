import seed from '../../../../content/content.seed.json';
import {
  contentSnapshotSchema,
  coordinatorSchema,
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

  describe('coordinators', () => {
    const base = { id: 'c1', name: 'A', role: 'Secretary', group: 'officer', order: 1 };

    it('treats phone and email as optional', () => {
      expect(coordinatorSchema.safeParse(base).success).toBe(true);
    });

    it('requires an international phone number', () => {
      expect(coordinatorSchema.safeParse({ ...base, phone: '+918921233481' }).success).toBe(true);
      expect(coordinatorSchema.safeParse({ ...base, phone: '8921233481' }).success).toBe(false);
    });

    it('rejects a malformed email and an unknown group', () => {
      expect(coordinatorSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false);
      expect(coordinatorSchema.safeParse({ ...base, group: 'boss' }).success).toBe(false);
    });

    it('defaults to no coordinators when the dataset has none', () => {
      const { coordinators: _removed, ...withoutTeam } = seed as Record<string, unknown>;
      const parsed = contentSnapshotSchema.parse(withoutTeam);
      expect(parsed.coordinators).toEqual([]);
    });
  });
});
