import { Service } from '@angular/core';
import type { CoreContent } from './content.schema';
import { ContentSource } from './content-source';

/**
 * Reads the small core JSON produced at build time by `scripts/fetch-content.ts`.
 * The dynamic import keeps the data in its own lazy chunk, out of the main bundle.
 */
@Service({ autoProvided: false })
export class StaticContentSource extends ContentSource {
  override async load(): Promise<CoreContent> {
    const module = await import('@content');
    return module.default as unknown as CoreContent;
  }
}
