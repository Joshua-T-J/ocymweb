import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import type { ContentImage } from '../content/content.schema';
import { ContentStore } from '../content/content.store';
import { absoluteUrl, type JsonLd } from './json-ld';
import { setJsonLdText } from './trusted-types';

export interface SeoPage {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly image?: ContentImage;
  readonly type?: 'website' | 'article';
  readonly noindex?: boolean;
  readonly jsonLd?: readonly JsonLd[];
}

const JSON_LD_SELECTOR = 'script[data-ocym-jsonld]';

/** Sets title, description, canonical, Open Graph, Twitter and JSON-LD for the current route. */
@Service()
export class SeoService {
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly store = inject(ContentStore);

  update(page: SeoPage): void {
    const site = this.store.site();
    const fullTitle = page.path === '/' ? page.title : `${page.title} | ${site.unitName}`;
    const url = absoluteUrl(site.siteUrl, page.path);
    const image = page.image ?? site.defaultOgImage;
    const imageUrl = absoluteUrl(site.siteUrl, image.url);

    this.titleService.setTitle(fullTitle);
    this.tag('name', 'description', page.description);
    this.tag('name', 'robots', page.noindex ? 'noindex, nofollow' : 'index, follow');
    this.tag('property', 'og:site_name', site.unitName);
    this.tag('property', 'og:title', fullTitle);
    this.tag('property', 'og:description', page.description);
    this.tag('property', 'og:type', page.type ?? 'website');
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', imageUrl);
    this.tag('property', 'og:image:alt', image.alt);
    this.tag('name', 'twitter:card', 'summary_large_image');
    this.tag('name', 'twitter:title', fullTitle);
    this.tag('name', 'twitter:description', page.description);
    this.tag('name', 'twitter:image', imageUrl);
    this.setCanonical(url);
    this.setJsonLd(page.jsonLd ?? []);
  }

  private tag(attr: 'name' | 'property', key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setJsonLd(items: readonly JsonLd[]): void {
    this.document.head.querySelectorAll(JSON_LD_SELECTOR).forEach((node) => node.remove());
    for (const item of items) {
      const script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute('data-ocym-jsonld', '');
      setJsonLdText(script, item);
      this.document.head.appendChild(script);
    }
  }
}
