import { ChangeDetectionStrategy, Component, OnDestroy } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { PasswordChangeService } from '../auth/password-change.service';
import { passwordHintReminder } from '../lib/messages';
import {
  MAX_PASSWORD_HINT_LENGTH,
  validateConfirmation,
  validateCurrentPassword,
  validateNewPassword,
  validatePasswordHint,
} from '../lib/validation';
import { rule, ruleWith } from '../lib/validators';
import { ServiceStatusService } from '../status/service-status.service';

/**
 * The form only. Its fields are checked as they are typed: each one that is empty or wrong
 * says so underneath, and the button stays off until none does. Pressing the button hands
 * the fields to PasswordChangeService, which goes to the home page, asks there before
 * anything is sent, and reports the result there too. Nothing comes back to this form.
 * Shown only behind AuthGuard, so a user is always present.
 */
@Component({
  selector: 'app-change-password',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent implements OnDestroy {
  readonly MAX_PASSWORD_HINT_LENGTH = MAX_PASSWORD_HINT_LENGTH;
  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', rule(validateCurrentPassword)],
    newPassword: ['', rule(validateNewPassword)],
    // Optional. It replaces the saved hint, which described the old password.
    passwordHint: ['', ruleWith('newPassword', validatePasswordHint)],
    // Typed twice so a slip of the finger is caught here; only one copy is sent.
    confirmation: ['', ruleWith('newPassword', validateConfirmation)],
  });
  private readonly subscription: Subscription;

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    readonly services: ServiceStatusService,
    private readonly change: PasswordChangeService,
  ) {
    // The hint and the confirmation are judged against the new password, so a change to the
    // new password is a reason to judge them again.
    const { newPassword, passwordHint, confirmation } = this.form.controls;
    this.subscription = newPassword.valueChanges.subscribe(() => {
      passwordHint.updateValueAndValidity();
      confirmation.updateValueAndValidity();
    });
  }

  // The saved hint, for the ? button on the current password.
  get reminder(): string | undefined {
    const user = this.auth.user;
    return user ? passwordHintReminder(user) : undefined;
  }

  /** Leaves for the home page, where the question is asked. */
  onSubmit(): void {
    // The button is off while a field is wrong; this covers the Enter key.
    if (this.form.invalid) return;

    const { currentPassword, newPassword, passwordHint } = this.form.getRawValue();
    this.change.ask({ currentPassword, newPassword, passwordHint: passwordHint.trim() });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
