import { Component, inject } from '@angular/core';
import { ContentStore } from '../../core/content/content.store';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-site-footer',
  imports: [Icon],
  host: { class: 'site-footer' },
  templateUrl: './site-footer.html',
})
export class SiteFooter {
  protected readonly site = inject(ContentStore).site;
}
