import type { ContentSnapshot } from './content.schema';

/**
 * Abstraction the rest of the app depends on. Swap the implementation in `app.config.ts`
 * (for example a live preview source) without touching any component.
 */
export abstract class ContentSource {
  abstract load(): Promise<ContentSnapshot>;
}
