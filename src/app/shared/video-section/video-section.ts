import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { ContentStore } from '../../core/content/content.store';
import { RouterLink } from '@angular/router';
import { Icon } from '../icon/icon';
import { YoutubePlayer } from '../youtube-player/youtube-player';

/** Latest YouTube videos (click-to-play), with a channel call-to-action when none are available. */
@Component({
  selector: 'app-video-section',
  imports: [DatePipe, RouterLink, Icon, YoutubePlayer],
  host: {
    class: 'container section--tight video-section',
    '[attr.aria-labelledby]': 'headingId()',
  },
  templateUrl: './video-section.html',
})
export class VideoSection {
  private readonly store = inject(ContentStore);
  readonly heading = input('Latest videos');
  readonly lead = input(
    'Services, programmes and events from St Stephen’s, on our YouTube channel.',
  );
  /** Unique per page so the section stays labelled when used more than once. */
  readonly headingId = input('video-h');

  protected readonly site = this.store.site;
  protected readonly featured = computed(() => this.store.latestVideos()[0]);
  protected readonly more = computed(() => this.store.latestVideos().slice(1));
}
