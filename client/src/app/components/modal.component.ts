import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { uniqueId } from '../lib/ids';

/**
 * The shell of a modal dialog. Put it in the page only while it is open (*ngIf).
 * Tab stays inside the dialog, Escape or a click outside closes it, and focus goes back to
 * whatever had it before when the dialog closes.
 *
 * The message goes between the tags. The buttons go there too, each marked `modalAction`.
 * Focus starts on whatever is marked `data-autofocus`, or else on the first button.
 */
@Component({
  selector: 'app-modal',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './modal.component.html',
})
export class ModalComponent implements AfterViewInit, OnDestroy {
  // Not named `title` and `role`: written as plain attributes, those would also land on
  // the <app-modal> element itself, as a tooltip and as a second dialog for screen readers.
  @Input({ required: true }) heading!: string;
  /** 'alertdialog' for a message the page raises by itself rather than one the visitor asked for. */
  @Input() dialogRole: 'dialog' | 'alertdialog' = 'dialog';
  /** Escape or a click outside the dialog. */
  @Output() readonly closed = new EventEmitter<void>();

  @ViewChild('dialog') private readonly dialog!: ElementRef<HTMLElement>;
  readonly titleId = uniqueId('modal-title');
  readonly bodyId = uniqueId('modal-body');
  private opener: HTMLElement | null = null;

  ngAfterViewInit(): void {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = this.dialog.nativeElement;
    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector('button'))?.focus();
  }

  ngOnDestroy(): void {
    this.opener?.focus();
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closed.emit();
      return;
    }
    if (event.key !== 'Tab') return;
    // Wrap Tab around the dialog's own fields and buttons so focus cannot reach the page behind.
    const stops = Array.from(this.dialog.nativeElement.querySelectorAll<HTMLElement>('input, button'));
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
}
