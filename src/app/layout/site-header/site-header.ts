import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { Icon } from '../../shared/icon/icon';
import { NAV_LINKS } from '../nav-links';

/** Scroll distance (px) after which the header condenses and gains its background. */
const CONDENSE_AFTER = 24;

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  host: {
    class: 'site-header',
    '[class.is-scrolled]': 'scrolled()',
    '(document:keydown.escape)': 'close()',
    '(window:scroll)': 'onScroll()',
  },
  templateUrl: './site-header.html',
})
export class SiteHeader {
  private readonly view = inject(DOCUMENT).defaultView;
  protected readonly site = inject(ContentStore).site;
  protected readonly links = NAV_LINKS;
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);

  protected onScroll(): void {
    this.scrolled.set((this.view?.scrollY ?? 0) > CONDENSE_AFTER);
  }

  protected toggle(): void {
    this.menuOpen.update((open) => !open);
  }

  protected close(): void {
    this.menuOpen.set(false);
  }
}
