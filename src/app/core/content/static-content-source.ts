import { Service } from '@angular/core';
import type { ContentSnapshot } from './content.schema';
import { ContentSource } from './content-source';

/**
 * Reads the JSON produced at build time by `scripts/fetch-content.ts`.
 * The tsconfig `@content` path falls back to the offline seed when no build output exists.
 * The dynamic import keeps the data in its own lazy chunk, out of the main bundle.
 */
@Service({ autoProvided: false })
export class StaticContentSource extends ContentSource {
  override async load(): Promise<ContentSnapshot> {
    const module = await import('@content');
    return module.default as unknown as ContentSnapshot;
  }
}
