import { httpResource } from '@angular/common/http';
import { computed, linkedSignal, type Signal } from '@angular/core';
import { dataUrl } from './data-paths';
import type { Page } from '../pagination/pagination';

export interface PagedList<T> {
  /** The latest successfully loaded page; stays on screen while the next one loads (no flicker). */
  readonly current: Signal<Page<T> | undefined>;
  readonly loading: Signal<boolean>;
  /** True when the requested page does not exist (for example `?page=9999`). */
  readonly missing: Signal<boolean>;
}

/**
 * Loads one JSON chunk whenever `path()` changes. Uses `httpResource`, so server-side rendering
 * waits for it, the result is handed to the browser through the transfer cache, and prerendered
 * pages already contain the list.
 */
export function pagedList<T>(path: () => string | undefined): PagedList<T> {
  const resource = httpResource<Page<T>>(() => {
    const value = path();
    return value ? dataUrl(value) : undefined;
  });
  const current = linkedSignal<Page<T> | undefined, Page<T> | undefined>({
    source: () => (resource.hasValue() ? resource.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  return {
    current,
    loading: resource.isLoading,
    missing: computed(() => resource.error() !== undefined && !resource.isLoading()),
  };
}
