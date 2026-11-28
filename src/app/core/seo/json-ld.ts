import type { ContentImage, NewsPost, SiteSettings } from '../content/content.schema';

export type JsonLd = Record<string, unknown>;

export function absoluteUrl(siteUrl: string, path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path; // Already absolute, e.g. an image on the Sanity CDN.
  }
  const base = siteUrl.replace(/\/+$/, '');
  if (!path || path === '/') {
    return `${base}/`;
  }
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Reads the pin position out of a Google Maps place link (`...!3d9.05!4d76.80...`). */
function coordinates(mapUrl: string): { latitude: number; longitude: number } | null {
  const match = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(mapUrl);
  return match ? { latitude: Number(match[1]), longitude: Number(match[2]) } : null;
}

export function churchJsonLd(site: SiteSettings): JsonLd {
  const point = coordinates(site.mapUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    '@id': `${absoluteUrl(site.siteUrl, '/')}#church`,
    name: site.churchName,
    alternateName: [site.unitName, ...(site.alternateNames ?? [])],
    url: absoluteUrl(site.siteUrl, '/'),
    logo: absoluteUrl(site.siteUrl, site.logo.url),
    image: absoluteUrl(site.siteUrl, site.defaultOgImage.url),
    telephone: site.phone,
    hasMap: site.mapUrl,
    ...(point ? { geo: { '@type': 'GeoCoordinates', ...point } } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Pandithitta, Thalavoor',
      addressLocality: 'Kollam',
      addressRegion: 'Kerala',
      postalCode: '691508',
      addressCountry: 'IN',
    },
    sameAs: [site.facebookUrl, site.youtubeUrl],
  };
}

/** Tells Google the site's name and the other names it goes by. */
export function websiteJsonLd(site: SiteSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.unitName,
    alternateName: site.alternateNames ?? [],
    url: absoluteUrl(site.siteUrl, '/'),
    inLanguage: ['en', 'ml'],
    publisher: { '@id': `${absoluteUrl(site.siteUrl, '/')}#church` },
  };
}

export function newsArticleJsonLd(post: NewsPost, site: SiteSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.excerpt,
    image: [absoluteUrl(site.siteUrl, post.cover.url)],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: absoluteUrl(site.siteUrl, `/news/${post.slug}`),
    author: { '@type': 'Organization', name: site.unitName },
    publisher: {
      '@type': 'Organization',
      name: site.unitName,
      logo: { '@type': 'ImageObject', url: absoluteUrl(site.siteUrl, site.logo.url) },
    },
  };
}

export function imageGalleryJsonLd(
  album: { readonly slug: string; readonly title: string },
  photos: readonly ContentImage[],
  site: SiteSettings,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: `${album.title} photos`,
    url: absoluteUrl(site.siteUrl, `/gallery/${album.slug}`),
    image: photos.slice(0, 12).map((photo: ContentImage) => absoluteUrl(site.siteUrl, photo.url)),
  };
}

export interface Crumb {
  readonly name: string;
  readonly path: string;
}

export function breadcrumbJsonLd(crumbs: readonly Crumb[], site: SiteSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(site.siteUrl, crumb.path),
    })),
  };
}
