import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { pagerItems } from '../../core/pagination/pagination';
import { Icon } from '../icon/icon';

/**
 * Crawlable pagination: every control is a real link to its own URL (`/news/page/3`), so it works
 * without JavaScript, can be opened in a new tab, and each page is prerendered for search engines.
 */
@Component({
  selector: 'app-pager',
  imports: [RouterLink, Icon],
  templateUrl: './pager.html',
})
export class Pager {
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();
  /** Router commands of page 1, e.g. `['/news']` or `['/news', 'category', 'events']`. */
  readonly basePath = input.required<readonly string[]>();

  protected readonly items = computed(() => pagerItems(this.page(), this.pageCount()));
  protected readonly previous = computed(() =>
    this.page() > 1 ? this.commands(this.page() - 1) : null,
  );
  protected readonly next = computed(() =>
    this.page() < this.pageCount() ? this.commands(this.page() + 1) : null,
  );

  protected commands(page: number): readonly string[] {
    return page === 1 ? this.basePath() : [...this.basePath(), 'page', String(page)];
  }
}
