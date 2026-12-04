import type { AbstractControl, ValidatorFn } from '@angular/forms';

// Adapters from the plain rules in validation.ts to Reactive Forms validators.
// A failed rule becomes the control error { message: '...' }; a passed one becomes null.

/** A validator from a rule that looks only at the control's own value. */
export function rule(check: (value: string) => string | null): ValidatorFn {
  return (control: AbstractControl) => {
    const message = check(String(control.value ?? ''));
    return message ? { message } : null;
  };
}

/**
 * A validator from a rule that also needs another field of the same form, named by `other`.
 * Angular runs a control's validators only when that control's own value changes, so the
 * form must ask for a fresh check when the other field changes:
 *   other.valueChanges.subscribe(() => control.updateValueAndValidity())
 */
export function ruleWith(
  other: string,
  check: (value: string, otherValue: string) => string | null,
): ValidatorFn {
  return (control: AbstractControl) => {
    const otherValue: unknown = control.parent?.get(other)?.value;
    const message = check(String(control.value ?? ''), String(otherValue ?? ''));
    return message ? { message } : null;
  };
}

/** What a control's validators say is wrong with it, or null when it is fine. */
export function validationMessage(control: AbstractControl): string | null {
  const message: unknown = control.errors?.['message'];
  return typeof message === 'string' ? message : null;
}
