import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { NewsSummary } from '../../core/content/content.schema';
import { Picture } from '../picture/picture';

@Component({
  selector: 'app-news-card',
  imports: [RouterLink, DatePipe, Picture],
  host: { class: 'news-card' },
  templateUrl: './news-card.html',
})
export class NewsCard {
  readonly post = input.required<NewsSummary>();
}
