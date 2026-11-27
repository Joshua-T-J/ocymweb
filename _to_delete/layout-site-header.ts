import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ContentStore } from '../core/content/content.store';
import { Icon } from '../shared/ui/icon';

interface NavLink {
  readonly label: string;
  readonly path: string;
  readonly exact: boolean;
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Home', path: '/', exact: true },
  { label: 'News', path: '/news', exact: false },
  { label: 'Gallery', path: '/gallery', exact: false },
  { label: 'History', path: '/history', exact: false },
  { label: 'Contact', path: '/contact', exact: false },
];

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  host: { class: 'site-header', '(document:keydown.escape)': 'close()' },
  template: `
    <div class="container site-header__bar">
      <a
        class="brand"
        routerLink="/"
        (click)="close()"
        [attr.aria-label]="site().unitName + ' home'"
      >
        <img [src]="site().logo.url" [attr.width]="56" [attr.height]="56" alt="" />
        <span class="brand__text"
          ><strong>St Stephen's OCYM</strong><small>Pandithitta</small></span
        >
      </a>
      <button
        type="button"
        class="icon-btn nav-toggle"
        (click)="toggle()"
        [attr.aria-expanded]="menuOpen()"
        aria-controls="site-nav"
        aria-label="Menu"
      >
        <app-icon [name]="menuOpen() ? 'close' : 'menu'" />
      </button>
      <nav id="site-nav" class="site-nav" [class.is-open]="menuOpen()" aria-label="Main">
        @for (link of links; track link.path) {
          <a
            [routerLink]="link.path"
            routerLinkActive="is-active"
            ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: link.exact }"
            (click)="close()"
            >{{ link.label }}</a
          >
        }
      </nav>
    </div>
  `,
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
