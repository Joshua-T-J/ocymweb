import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import type { ContentImage } from '../../core/content/content.schema';
import { ocymImageLoader } from '../../core/images/image-loader';
import { Icon } from './icon';

/** Uses the native <dialog>: focus trap, Escape and inert background come from the browser. */
@Component({
  selector: 'app-lightbox',
  imports: [Icon],
  host: { class: 'lightbox' },
  template: `
    <dialog
      #dialog
      class="lightbox__dialog"
      aria-label="Photo viewer"
      (click)="onBackdrop($event)"
      (keydown.arrowright)="step(1)"
      (keydown.arrowleft)="step(-1)"
    >
      @if (current(); as photo) {
        <figure>
          <img
            [src]="src()"
            [attr.width]="photo.width"
            [attr.height]="photo.height"
            [alt]="photo.alt"
          />
          <figcaption>
            {{ photo.caption ?? photo.alt }}
            <span class="muted">({{ index() + 1 }} / {{ photos().length }})</span>
          </figcaption>
        </figure>
      }
      <button type="button" class="icon-btn lightbox__close" (click)="close()" aria-label="Close">
        <app-icon name="close" />
      </button>
      <button
        type="button"
        class="icon-btn lightbox__prev"
        (click)="step(-1)"
        aria-label="Previous photo"
      >
        <app-icon name="chevron-left" />
      </button>
      <button
        type="button"
        class="icon-btn lightbox__next"
        (click)="step(1)"
        aria-label="Next photo"
      >
        <app-icon name="chevron-right" />
      </button>
    </dialog>
  `,
})
export class Lightbox {
  readonly photos = input.required<readonly ContentImage[]>();
  protected readonly index = signal(0);
  protected readonly current = computed<ContentImage | undefined>(
    () => this.photos()[this.index()],
  );
  protected readonly src = computed(() => {
    const photo = this.current();
    return photo ? ocymImageLoader({ src: photo.url, width: 1600 }) : '';
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(position: number): void {
    this.index.set(position);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected step(delta: number): void {
    const total = this.photos().length;
    this.index.update((current) => (current + delta + total) % total);
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
