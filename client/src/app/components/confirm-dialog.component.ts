import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * A modal yes/no question. Put it in the page only while it is open (*ngIf).
 * Focus starts on Cancel, and Escape or a click outside cancels.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-modal [heading]="heading" (closed)="cancelled.emit()">
      <p *ngIf="message !== undefined">{{ message }}</p>
      <button modalAction type="button" class="btn btn-secondary" (click)="cancelled.emit()" [disabled]="busy">
        {{ cancelLabel }}
      </button>
      <button modalAction type="button" class="btn btn-primary" (click)="confirmed.emit()" [disabled]="busy">
        {{ confirmLabel }}
      </button>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  @Input({ required: true }) heading!: string;
  /** One sentence saying what confirming will do. Left out when the title says it all. */
  @Input() message?: string;
  @Input({ required: true }) confirmLabel!: string;
  @Input({ required: true }) cancelLabel!: string;
  /** True while the confirmed action is running; both buttons wait. */
  @Input() busy = false;
  @Output() readonly confirmed = new EventEmitter<void>();
  @Output() readonly cancelled = new EventEmitter<void>();
}
