import { Component, computed, ElementRef, inject, input, Renderer2, signal } from '@angular/core';
import type { ContentImage, LatestVideo } from '../../core/content/content.schema';
import { Icon } from '../icon/icon';
import { Picture } from '../picture/picture';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * Click-to-play YouTube embed. A thumbnail is shown first and the real iframe (privacy-enhanced
 * youtube-nocookie.com) is created only on click, so the page stays light and YouTube sets no
 * cookies for visitors who never press play.
 *
 * The iframe is built with the Renderer instead of a trusted-URL bypass: the URL is
 * assembled from a fixed origin plus an id that must match `VIDEO_ID`, so no unchecked value can
 * reach the DOM, and the project-wide ban on Angular's sanitiser bypass stays intact.
 */
@Component({
  selector: 'app-youtube-player',
  imports: [Icon, Picture],
  host: { class: 'yt' },
  templateUrl: './youtube-player.html',
})
export class YoutubePlayer {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  readonly video = input.required<LatestVideo>();
  protected readonly playing = signal(false);

  protected readonly thumbnail = computed<ContentImage>(() => ({
    url: `https://i.ytimg.com/vi/${this.video().id}/hqdefault.jpg`,
    width: 480,
    height: 360,
    alt: '',
  }));

  protected play(): void {
    const { id, title } = this.video();
    if (!VIDEO_ID.test(id)) {
      return;
    }
    const frame = this.renderer.createElement('iframe') as HTMLIFrameElement;
    this.renderer.setAttribute(frame, 'src', `${EMBED_ORIGIN}/embed/${id}?autoplay=1&rel=0`);
    this.renderer.setAttribute(frame, 'title', title);
    this.renderer.setAttribute(
      frame,
      'allow',
      'autoplay; encrypted-media; fullscreen; picture-in-picture',
    );
    this.renderer.setAttribute(frame, 'referrerpolicy', 'strict-origin-when-cross-origin');
    this.renderer.appendChild(this.host.nativeElement, frame);
    this.playing.set(true);
  }
}
