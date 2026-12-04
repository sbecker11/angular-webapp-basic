import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { errorMessage } from '../lib/messages';
import { AuthService } from './auth.service';

/** What the change-password form hands over when its button is pressed. */
export interface PasswordDraft {
  currentPassword: string;
  newPassword: string;
  /** The hint for the new password. Empty means none, and nothing is sent for it. */
  passwordHint: string;
}

/**
 * Carries a password change from its form to the home page. The form (ChangePasswordComponent)
 * only checks the fields. The question, the request and the result happen here, over the
 * home page, which is why this is a service and not part of the form: the form is gone by
 * then. PasswordChangeDialogsComponent, in the layout, draws the dialogs from these fields.
 * Whatever the answer and whatever the outcome, the visitor ends on the home page: a change
 * the server refused is reported in a dialog there, not back on the form.
 */
@Injectable({ providedIn: 'root' })
export class PasswordChangeService {
  /** The change waiting for its "Change your password?" answer. */
  pending: PasswordDraft | null = null;
  // The result, shown in a dialog: done, or the reason nothing was changed.
  announcing = false;
  failure: string | null = null;
  submitting = false;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {
    // Nothing typed outlives the session it was typed in.
    this.auth.user$.subscribe((user) => {
      if (!user) this.pending = null;
    });
  }

  /** Leaves the form for the home page and asks "Change your password?" there. Sends nothing. */
  ask(draft: PasswordDraft): void {
    this.failure = null;
    void this.router.navigateByUrl('/').then(() => (this.pending = draft));
  }

  /** The answer was yes: send the change. */
  confirm(): void {
    const { pending } = this;
    const user = this.auth.user;
    if (!pending || !user) return;
    this.submitting = true;
    this.auth
      // The server's profile update always takes the name, so the saved one goes along unchanged.
      .updateProfile({
        displayName: user.displayName,
        newPassword: pending.newPassword,
        ...(pending.passwordHint ? { passwordHint: pending.passwordHint } : {}),
        currentPassword: pending.currentPassword,
      })
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.pending = null;
        }),
      )
      .subscribe({
        next: () => (this.announcing = true),
        // Nothing was saved. Said here, on the home page; what was typed is not kept.
        error: (caught: unknown) => (this.failure = errorMessage(caught)),
      });
  }

  /** The answer was no. */
  cancel(): void {
    this.pending = null;
  }
}
