import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  startWith,
  switchMap,
  takeUntil,
  timer,
} from 'rxjs';
import { AuthApiService } from '../api/auth-api.service';
import { AuthService } from '../auth/auth.service';
import { errorMessage, passwordHintReminder } from '../lib/messages';
import { validateCurrentPassword, validateEmail } from '../lib/validation';
import { rule } from '../lib/validators';
import { ServiceStatusService } from '../status/service-status.service';

/** How long the email must stay unchanged before its password hint is looked up. */
export const HINT_LOOKUP_DELAY_MS = 500;

@Component({
  selector: 'app-login',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit, OnDestroy {
  // The validators run as the fields are typed in, so the messages follow the typing: each
  // field that is empty or wrong says so underneath, and the button stays off.
  readonly form = this.fb.nonNullable.group({
    email: ['', rule(validateEmail)],
    password: ['', rule(validateCurrentPassword)],
  });
  formError: string | null = null;
  submitting = false;
  // The hint found for an email, kept with that email so it is never shown for another one.
  private found: { email: string; passwordHint: string | null } | null = null;
  private readonly destroyed$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    readonly services: ServiceStatusService,
    private readonly api: AuthApiService,
    private readonly router: Router,
    private readonly location: Location,
  ) {}

  // Emails are stored trimmed and lower-cased, so compare and ask the same way.
  get typedEmail(): string {
    return this.form.controls.email.value.trim().toLowerCase();
  }

  // Only for the email in the field right now: change a letter and the ? goes at once.
  get reminder(): string | undefined {
    return this.found && this.found.email === this.typedEmail
      ? passwordHintReminder(this.found)
      : undefined;
  }

  ngOnInit(): void {
    // A signed-in visitor has no business here. Also how a successful login moves on: the
    // user appears, and this goes to where AuthGuard said the visitor was headed.
    this.auth.user$.pipe(filter(Boolean), takeUntil(this.destroyed$)).subscribe(() => {
      const from = (this.location.getState() as { from?: string } | null)?.from ?? '/profile';
      void this.router.navigateByUrl(from, { replaceUrl: true });
    });

    // Once a whole email has been typed and left alone for a moment, ask whether it has a
    // password hint. Not on every keystroke: lookups count against the API's rate limit.
    const typedEmail$ = this.form.controls.email.valueChanges.pipe(
      startWith(null),
      map(() => this.typedEmail),
      distinctUntilChanged(),
    );
    const signedOut$ = this.auth.state$.pipe(
      map((state) => state.status === 'ready' && !state.user),
      distinctUntilChanged(),
    );
    combineLatest([typedEmail$, signedOut$, this.services.down$])
      .pipe(
        // switchMap drops the wait, or the answer, for an email that has since changed.
        switchMap(([email, signedOut, down]) =>
          !signedOut || down || validateEmail(email) !== null
            ? EMPTY
            : timer(HINT_LOOKUP_DELAY_MS).pipe(
                switchMap(() => this.api.fetchPasswordHint(email)),
                map((passwordHint) => ({ email, passwordHint })),
                // No answer means no ? button; logging in does not depend on it.
                catchError(() => EMPTY),
              ),
        ),
        takeUntil(this.destroyed$),
      )
      .subscribe((found) => (this.found = found));
  }

  onSubmit(): void {
    // The button is off while a field is wrong; this covers the Enter key.
    if (this.form.invalid) return;

    this.formError = null;
    this.submitting = true;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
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
