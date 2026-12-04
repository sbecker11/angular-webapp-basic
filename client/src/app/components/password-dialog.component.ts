import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { AuthService } from '../auth/auth.service';
import { uniqueId } from '../lib/ids';
import { passwordHintReminder } from '../lib/messages';
import { validateCurrentPassword } from '../lib/validation';

/**
 * A modal that asks for the current password before a change is made. Put it in the page
 * only while it is open (*ngIf). Focus starts in the password field, Enter confirms, and
 * Escape or a click outside cancels. The password lives only in this dialog and is gone when
 * it closes.
 */
@Component({
  selector: 'app-password-dialog',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './password-dialog.component.html',
})
export class PasswordDialogComponent {
  @Input({ required: true }) heading!: string;
  /** One sentence saying why the password is asked for. */
  @Input({ required: true }) message!: string;
  @Input({ required: true }) confirmLabel!: string;
  @Input({ required: true }) cancelLabel!: string;
  /** What the server said about the password, if it refused it. */
  @Input() error: string | null = null;
  /** True while the confirmed action is running; both buttons wait. */
  @Input() busy = false;
  @Output() readonly confirmed = new EventEmitter<string>();
  @Output() readonly cancelled = new EventEmitter<void>();

  readonly formId = uniqueId('password-form');
  readonly form = this.fb.nonNullable.group({ currentPassword: '' });
  /** Set when the button is pressed with nothing typed. */
  missing: string | null = null;

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
  ) {}

  // Asked only of someone signed in, so their own hint is at hand for the ? button.
  get reminder(): string | undefined {
    const user = this.auth.user;
    return user ? passwordHintReminder(user) : undefined;
  }

  onSubmit(): void {
    const password = this.form.controls.currentPassword.value;
    this.missing = validateCurrentPassword(password);
    if (!this.missing) this.confirmed.emit(password);
  }
}
