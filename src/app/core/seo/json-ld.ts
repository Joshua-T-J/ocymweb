import type { ContentImage, NewsPost, SiteSettings } from '../content/content.schema';

export type JsonLd = Record<string, unknown>;

export function absoluteUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  if (!path || path === '/') {
    return `${base}/`;
  }
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function churchJsonLd(site: SiteSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: site.churchName,
    alternateName: site.unitName,
    url: absoluteUrl(site.siteUrl, '/'),
    logo: site.logo.url,
    image: site.defaultOgImage.url,
    telephone: site.phone,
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

export function newsArticleJsonLd(post: NewsPost, site: SiteSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.excerpt,
    image: [post.cover.url],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: absoluteUrl(site.siteUrl, `/news/${post.slug}`),
    author: { '@type': 'Organization', name: site.unitName },
    publisher: {
      '@type': 'Organization',
      name: site.unitName,
      logo: { '@type': 'ImageObject', url: site.logo.url },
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
    image: photos.slice(0, 12).map((photo: ContentImage) => photo.url),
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
