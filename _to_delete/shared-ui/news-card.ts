import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { NewsPost } from '../../core/content/content.schema';
import { Picture } from './picture';

@Component({
  selector: 'app-news-card',
  imports: [RouterLink, DatePipe, Picture],
  host: { class: 'card news-card' },
  template: `
    <a
      class="news-card__media"
      [routerLink]="['/news', post().slug]"
      tabindex="-1"
      aria-hidden="true"
    >
      <app-picture [image]="post().cover" sizes="(min-width: 900px) 360px, 100vw" />
    </a>
    <div class="news-card__body">
      <p class="meta">
        <span class="tag">{{ post().category }}</span>
        <time [attr.datetime]="post().publishedAt">{{
          post().publishedAt | date: 'd MMM y' : '+0530'
        }}</time>
      </p>
      <h3>
        <a [routerLink]="['/news', post().slug]">{{ post().title }}</a>
      </h3>
      <p>{{ post().excerpt }}</p>
    </div>
  `,
})
export class NewsCard {
  readonly post = input.required<NewsPost>();
}
