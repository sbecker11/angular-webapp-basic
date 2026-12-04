import { ChangeDetectionStrategy, Component, OnDestroy } from '@angular/core';
import { FormBuilder, ValidatorFn } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { ApiError } from '../api/api-error';
import type { User } from '../api/auth-api.service';
import { AuthService } from '../auth/auth.service';
import { errorMessage } from '../lib/messages';
import { validateEmail, validateRequired } from '../lib/validation';
import { rule } from '../lib/validators';
import { ServiceStatusService } from '../status/service-status.service';

/** Emails are stored trimmed and lower-cased, so they are compared the same way. */
function normalised(email: string): string {
  return email.trim().toLowerCase();
}

/** Shown only behind AuthGuard, so a user is always present. */
@Component({
  selector: 'app-profile',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnDestroy {
  // An email the server refused as someone else's, so the field can keep saying so.
  private refusedEmail: { email: string; message: string } | null = null;
  private readonly notRefused: ValidatorFn = (control) =>
    this.refusedEmail?.email === normalised(String(control.value))
      ? { message: this.refusedEmail.message }
      : null;

  // The validators run as the fields are typed in, so the messages follow the typing: each
  // field that is empty or wrong says so underneath, and the button stays off.
  readonly form = this.fb.nonNullable.group({
    displayName: [this.auth.user?.displayName ?? '', rule(validateRequired)],
    email: [this.auth.user?.email ?? '', [rule(validateEmail), this.notRefused]],
  });
  formError: string | null = null;
  savedMessage: string | null = null;
  submitting = false;
  // The dialog that asks for the current password, and what the server said about it.
  askingPassword = false;
  passwordError: string | null = null;
  private readonly subscription: Subscription;

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    readonly services: ServiceStatusService,
  ) {
    // Any edit means the "saved" message no longer describes the form.
    this.subscription = this.form.valueChanges.subscribe(() => (this.savedMessage = null));
  }

  // Each value is compared with what is saved, so typing the old one back counts as no change.
  // Either change is confirmed with the current password, which a dialog asks for on save.
  // The password itself is changed on its own page (ChangePasswordComponent).
  emailChanged(user: User): boolean {
    return normalised(this.form.controls.email.value) !== user.email;
  }

  hasChanges(user: User): boolean {
    return this.form.controls.displayName.value.trim() !== user.displayName || this.emailChanged(user);
  }

  promptMessage(user: User): string {
    const needed = 'Your current password is needed to save these changes.';
    return this.emailChanged(user) ? `${needed} Your other devices will be signed out.` : needed;
  }

  /** Asks for the password. Nothing is sent until it is given. */
  onSubmit(): void {
    // The button is off while a field is wrong; this covers the Enter key.
    if (this.form.invalid) return;

    this.formError = null;
    this.savedMessage = null;
    this.passwordError = null;
    this.askingPassword = true;
  }

  save(user: User, currentPassword: string): void {
    const { displayName, email } = this.form.getRawValue();
    const emailChanged = this.emailChanged(user);
    this.submitting = true;
    this.auth
      .updateProfile({
        displayName: displayName.trim(),
        ...(emailChanged ? { email: email.trim() } : {}),
        currentPassword,
      })
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => {
          this.askingPassword = false;
          this.savedMessage = emailChanged
            ? 'Your changes were saved. Other devices were signed out.'
            : 'Your changes were saved.';
        },
        // Nothing was saved. Put the message next to the field it is about, when there is one.
        error: (caught: unknown) => {
          const code = caught instanceof ApiError ? caught.code : null;
          if (code === 'wrong_current_password') {
            // The dialog stays open for another try.
            this.passwordError = errorMessage(caught);
            return;
          }
          this.askingPassword = false;
          if (code === 'email_taken') {
            this.refusedEmail = { email: normalised(email), message: errorMessage(caught) };
            // A validator runs when its control's value changes. This one's answer changed
            // for another reason, so ask for it again.
            this.form.controls.email.updateValueAndValidity();
          } else {
            this.formError = errorMessage(caught);
          }
        },
      });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
