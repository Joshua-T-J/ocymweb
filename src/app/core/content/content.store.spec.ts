import { TestBed } from '@angular/core/testing';
import seed from '../../../../content/content.seed.json';
import { contentSnapshotSchema, type CoreContent } from './content.schema';
import { ContentSource } from './content-source';
import { ContentStore } from './content.store';
import { splitSnapshot } from '../../../shared/content-split';

const { core } = splitSnapshot(contentSnapshotSchema.parse(seed));

class FakeSource extends ContentSource {
  calls = 0;
  override async load(): Promise<CoreContent> {
    this.calls++;
    return core;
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

  it('exposes album summaries and totals without shipping every photo', async () => {
    await store.load();
    expect(store.totals().photos).toBe(62);
    expect(store.albums().reduce((sum, album) => sum + album.photoCount, 0)).toBe(62);
    expect(store.findAlbum('does-not-exist')).toBeUndefined();
    expect(store.latestNews().length).toBeLessThanOrEqual(6);
  });
});
