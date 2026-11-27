import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../core/content/content.store';
import { Icon } from '../shared/ui/icon';
import { NAV_LINKS } from './site-header';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, Icon],
  host: { class: 'site-footer' },
  template: `
    <div class="container footer-grid">
      <section aria-labelledby="f-contact">
        <h2 id="f-contact">Contact</h2>
        <address>
          @for (line of site().addressLines; track line) {
            {{ line }}<br />
          }
        </address>
        <p>
          <a [href]="'tel:' + site().phone">{{ site().phone }}</a>
        </p>
      </section>
      <nav aria-labelledby="f-links">
        <h2 id="f-links">Explore</h2>
        <ul>
          @for (link of links; track link.path) {
            <li>
              <a [routerLink]="link.path">{{ link.label }}</a>
            </li>
          }
        </ul>
      </nav>
      <nav aria-labelledby="f-res">
        <h2 id="f-res">Resources</h2>
        <ul>
          @for (link of site().resourceLinks; track link.url) {
            <li>
              <a [href]="link.url" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
            </li>
          }
        </ul>
      </nav>
    </div>
    <div class="container footer-social">
      <ul class="social" aria-label="Follow us">
        <li>
          <a
            class="icon-btn"
            [href]="site().facebookUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            ><app-icon name="facebook"
          /></a>
        </li>
        <li>
          <a
            class="icon-btn"
            [href]="site().youtubeUrl"
            target="_blank"
            rel="noopener noreferrer"
            [attr.aria-label]="'YouTube: ' + site().youtubeLabel"
            ><app-icon name="youtube"
          /></a>
        </li>
        <li>
          <a
            class="icon-btn"
            [href]="site().mapUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Find us on Google Maps"
            ><app-icon name="pin"
          /></a>
        </li>
        <li>
          <a class="icon-btn" [href]="'tel:' + site().phone" aria-label="Call us"
            ><app-icon name="phone"
          /></a>
        </li>
      </ul>
      <p class="credit">{{ site().creditLine }}</p>
    </div>
  `,
})
export class SiteFooter {
  protected readonly site = inject(ContentStore).site;
  protected readonly links = NAV_LINKS;
}
