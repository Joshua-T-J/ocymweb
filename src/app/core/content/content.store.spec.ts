import { TestBed } from '@angular/core/testing';
import seed from '../../../../content/content.seed.json';
import type { ContentSnapshot } from './content.schema';
import { ContentSource } from './content-source';
import { ContentStore } from './content.store';

class FakeSource extends ContentSource {
  calls = 0;
  override async load(): Promise<ContentSnapshot> {
    this.calls++;
    return seed as unknown as ContentSnapshot;
  }
}

describe('ContentStore', () => {
  let source: FakeSource;
  let store: ContentStore;

  beforeEach(() => {
    source = new FakeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ContentSource, useValue: source }] });
    store = TestBed.inject(ContentStore);
  });

  it('loads once even when called repeatedly', async () => {
    await Promise.all([store.load(), store.load()]);
    await store.load();
    expect(source.calls).toBe(1);
  });

  it('throws a clear error when read before loading', () => {
    expect(() => store.site()).toThrow(/not been loaded/);
  });

  it('exposes sorted news and a total photo count', async () => {
    await store.load();
    const dates = store.news().map((post) => Date.parse(post.publishedAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
    expect(store.totalPhotos()).toBe(62);
    expect(store.findNews('does-not-exist')).toBeUndefined();
  });
});
