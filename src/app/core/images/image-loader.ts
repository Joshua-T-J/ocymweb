import type { ImageLoader } from '@angular/common';

const SANITY_CDN = 'https://cdn.sanity.io/';

/**
 * Sanity serves resized, format-negotiated images from URL parameters.
 * Any other host (for example the offline seed) is returned unchanged.
 */
export const ocymImageLoader: ImageLoader = (config) => {
  if (!config.src.startsWith(SANITY_CDN)) {
    return config.src;
  }
  const params = new URLSearchParams({ auto: 'format', fit: 'max', q: '75' });
  if (config.width) {
    params.set('w', String(config.width));
  }
  return `${config.src}?${params.toString()}`;
};

export function isOptimisableUrl(url: string): boolean {
  return url.startsWith(SANITY_CDN);
}
