import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import type { ContentImage } from '../../core/content/content.schema';
import { ocymImageLoader } from '../../core/images/image-loader';
import { Icon } from '../icon/icon';

/** Uses the native <dialog>: focus trap, Escape and inert background come from the browser. */
@Component({
  selector: 'app-lightbox',
  imports: [Icon],
  templateUrl: './lightbox.html',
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
    this.index.update((value) => (value + delta + total) % total);
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
