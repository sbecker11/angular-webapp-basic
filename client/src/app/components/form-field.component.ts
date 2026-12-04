import { ChangeDetectionStrategy, Component, Input, OnDestroy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { uniqueId } from '../lib/ids';
import { validationMessage } from '../lib/validators';

/** How long a reminder stays on screen after its ? button is pressed. */
export const REMINDER_MS = 2000;

/**
 * A labelled input with its hint and error wired up for screen readers.
 * A password field also gets an icon button at its right edge that shows what was typed
 * (an eye) and hides it again (an eye struck through). Each field keeps its own state, and
 * starts hidden. With `reminder`, a ? button sits to the left of the eye.
 */
@Component({
  selector: 'app-form-field',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './form-field.component.html',
})
export class FormFieldComponent implements OnDestroy {
  @Input({ required: true }) label!: string;
  /** The form's control for this field: it holds the value, and its validators say what is wrong. */
  @Input({ required: true }) control!: FormControl<string>;
  @Input() name?: string;
  @Input() type?: string;
  @Input() autocomplete?: string;
  @Input() maxlength?: number;
  @Input() hint?: string;
  /**
   * What is wrong with this field, for a page that works it out itself: null says nothing is.
   * Left out, the control's own validators say.
   */
  @Input() error?: string | null;
  /**
   * For a field that takes a password the user already has (a "Current password" field, or
   * the login page's): the line to remind the user with, their saved password hint. Adds a
   * ? button, left of the eye, that shows the line under the field for two seconds. Leave it
   * undefined when no hint is saved: the field then has no ? button.
   */
  @Input() reminder?: string;
  /** Where a dialog should put the focus when it opens. */
  @Input() autofocus = false;

  readonly id = uniqueId('field');
  readonly hintId = `${this.id}-hint`;
  readonly errorId = `${this.id}-error`;
  revealed = false;
  reminding = false;
  private reminderTimer: ReturnType<typeof setTimeout> | null = null;

  get isPassword(): boolean {
    return this.type === 'password';
  }

  get message(): string | null {
    return this.error !== undefined ? this.error : validationMessage(this.control);
  }

  get describedBy(): string | null {
    const ids = [this.hint ? this.hintId : null, this.message ? this.errorId : null];
    return ids.filter(Boolean).join(' ') || null;
  }

  /** Shows the reminder for two seconds. Pressing again while it shows starts the two seconds over. */
  remind(): void {
    if (this.reminderTimer) clearTimeout(this.reminderTimer);
    this.reminding = true;
    this.reminderTimer = setTimeout(() => (this.reminding = false), REMINDER_MS);
  }

  // A field that goes away takes its timer with it.
  ngOnDestroy(): void {
    if (this.reminderTimer) clearTimeout(this.reminderTimer);
  }
}
