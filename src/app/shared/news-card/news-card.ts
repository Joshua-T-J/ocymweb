import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { NewsSummary } from '../../core/content/content.schema';
import { NEWS_LANGUAGE_LABELS } from '../../core/content/news-languages';
import { Picture } from '../picture/picture';

@Component({
  selector: 'app-news-card',
  imports: [RouterLink, DatePipe, Picture],
  host: { class: 'news-card' },
  templateUrl: './news-card.html',
})
export class NewsCard {
  readonly post = input.required<NewsSummary>();
  protected readonly languageLabel = computed(() => NEWS_LANGUAGE_LABELS[this.post().language]);
}
