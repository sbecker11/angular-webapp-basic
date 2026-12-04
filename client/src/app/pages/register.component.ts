import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, filter, takeUntil } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { errorMessage } from '../lib/messages';
import {
  isValid,
  MAX_PASSWORD_HINT_LENGTH,
  validateEmail,
  validateNewPassword,
  validatePasswordHint,
  validateRequired,
} from '../lib/validation';
import { ServiceStatusService } from '../status/service-status.service';

@Component({
  selector: 'app-register',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './register.component.html',
})
export class RegisterComponent implements OnInit, OnDestroy {
  readonly MAX_PASSWORD_HINT_LENGTH = MAX_PASSWORD_HINT_LENGTH;
  // No validators on the controls: this form is checked when its button is pressed, and
  // fieldErrors keeps what was found then.
  readonly form = this.fb.nonNullable.group({
    displayName: '',
    email: '',
    password: '',
    passwordHint: '',
  });
  fieldErrors: Record<string, string | null> = {};
  formError: string | null = null;
  submitting = false;
  private readonly destroyed$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    readonly services: ServiceStatusService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    // A signed-in visitor has no business here. Also how a successful registration moves
    // on: the user appears, and this goes to the home page.
    this.auth.user$.pipe(filter(Boolean), takeUntil(this.destroyed$)).subscribe(() => {
      void this.router.navigateByUrl('/', { replaceUrl: true });
    });
  }

  onSubmit(): void {
    const { displayName, email, password, passwordHint } = this.form.getRawValue();
    this.fieldErrors = {
      displayName: validateRequired(displayName),
      email: validateEmail(email),
      password: validateNewPassword(password),
      passwordHint: validatePasswordHint(passwordHint, password),
    };
    if (!isValid(this.fieldErrors)) return;

    this.formError = null;
    this.submitting = true;
    this.auth
      .register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        // Optional: left empty, nothing is sent and no hint is saved.
        ...(passwordHint.trim() ? { passwordHint: passwordHint.trim() } : {}),
      })
      .subscribe({
        error: (error: unknown) => {
          this.formError = errorMessage(error);
          this.submitting = false;
        },
      });
  }

  ngOnDestroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
  }
}
