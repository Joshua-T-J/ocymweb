import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { Icon } from '../../shared/icon/icon';
import { NAV_LINKS } from '../nav-links';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  host: { class: 'site-header', '(document:keydown.escape)': 'close()' },
  templateUrl: './site-header.html',
})
export class SiteHeader {
  protected readonly site = inject(ContentStore).site;
  protected readonly links = NAV_LINKS;
  protected readonly menuOpen = signal(false);

  protected toggle(): void {
    this.menuOpen.update((open) => !open);
  }

  protected close(): void {
    this.menuOpen.set(false);
  }
}
