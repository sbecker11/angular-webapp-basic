import { ChangeDetectionStrategy, Component, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import type { ServiceName } from '../api/health-api.service';
import { ServiceStatusService } from '../status/service-status.service';

/** What to call each service, and what its outage means for the visitor. */
const SERVICES: Record<ServiceName, { name: string; effect: string }> = {
  api: { name: 'API server', effect: 'nothing can be loaded or saved.' },
  database: { name: 'Database', effect: 'logging in, registering and saving changes do not work.' },
};

/**
 * Tells the visitor which back-end services are down. A modal dialog announces each outage;
 * once it is dismissed, a line under the header stays for as long as the outage lasts, so
 * the switched-off buttons are never a mystery. Shows nothing while everything is up.
 */
@Component({
  selector: 'app-service-status-notice',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './service-status-notice.component.html',
})
export class ServiceStatusNoticeComponent implements OnDestroy {
  readonly SERVICES = SERVICES;
  unavailable: ServiceName[] = [];
  /** The outages the visitor has already been told about and dismissed. */
  acknowledged: ServiceName[] = [];
  checking = false;
  private readonly subscription: Subscription;

  constructor(private readonly services: ServiceStatusService) {
    this.subscription = services.unavailable$.subscribe((unavailable) => {
      this.unavailable = unavailable;
      // Forget a dismissal once its service is back, so that its next outage is announced again.
      this.acknowledged = this.acknowledged.filter((name) => unavailable.includes(name));
    });
  }

  /** True once every current outage has been dismissed. Any other one opens the dialog again. */
  get allAcknowledged(): boolean {
    return this.unavailable.every((name) => this.acknowledged.includes(name));
  }

  get names(): string {
    return this.unavailable.map((name) => SERVICES[name].name).join(', ');
  }

  checkNow(): void {
    this.checking = true;
    void this.services.check().finally(() => (this.checking = false));
  }

  dismiss(): void {
    this.acknowledged = this.unavailable;
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
