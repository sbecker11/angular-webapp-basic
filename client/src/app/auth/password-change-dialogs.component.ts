import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ServiceStatusService } from '../status/service-status.service';
import { PasswordChangeService } from './password-change.service';

/**
 * The dialogs of a password change: the question before it, and the result after it. They
 * are drawn from PasswordChangeService, and sit in the layout so that they show over
 * whichever page is open, which by then is the home page.
 */
@Component({
  selector: 'app-password-change-dialogs',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './password-change-dialogs.component.html',
})
export class PasswordChangeDialogsComponent {
  constructor(
    readonly change: PasswordChangeService,
    readonly services: ServiceStatusService,
  ) {}
}
