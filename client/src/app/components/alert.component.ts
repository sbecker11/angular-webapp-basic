import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** A message about the whole form. Errors interrupt screen readers; successes wait their turn. */
@Component({
  selector: 'app-alert',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <p class="alert alert-{{ kind }}" [attr.role]="kind === 'error' ? 'alert' : 'status'">
      <ng-content></ng-content>
    </p>
  `,
})
export class AlertComponent {
  @Input({ required: true }) kind!: 'error' | 'success';
}
