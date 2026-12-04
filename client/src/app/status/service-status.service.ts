import { Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  Subscription,
  distinctUntilChanged,
  firstValueFrom,
  interval,
  map,
  switchMap,
} from 'rxjs';
import { HealthApiService, type ServiceName } from '../api/health-api.service';
import { ServerTroubleService } from '../api/server-trouble.service';

/** How often to ask while everything is up, and while something is down. */
const POLL_MS = { up: 30_000, down: 5_000 };

function sameServices(a: ServiceName[], b: ServiceName[]): boolean {
  return a.length === b.length && a.every((name, i) => name === b[i]);
}

/**
 * Knows which back-end services are down. It asks GET /api/health when the app starts, on a
 * timer after that (more often during an outage, so recovery shows up quickly), and at once
 * whenever an API call fails in a way that points at the server.
 */
@Injectable({ providedIn: 'root' })
export class ServiceStatusService implements OnDestroy {
  private readonly unavailable = new BehaviorSubject<ServiceName[]>([]);
  /** The services known to be down right now. Empty when all is well. */
  readonly unavailable$ = this.unavailable.asObservable();
  /**
   * True while a service is down, which is when every button that talks to the server should
   * be off: each of them needs both the API and the database.
   */
  readonly down$ = this.unavailable$.pipe(
    map((services) => services.length > 0),
    distinctUntilChanged(),
  );
  private inFlight: Promise<ServiceName[]> | null = null;
  private readonly subscriptions = new Subscription();

  constructor(
    private readonly health: HealthApiService,
    trouble: ServerTroubleService,
  ) {
    void this.check();
    this.subscriptions.add(trouble.reports$.subscribe(() => void this.check()));
    this.subscriptions.add(
      this.down$
        .pipe(switchMap((down) => interval(down ? POLL_MS.down : POLL_MS.up)))
        .subscribe(() => void this.check()),
    );
  }

  /** The same as down$, for code that needs the answer now rather than every answer. */
  get down(): boolean {
    return this.unavailable.value.length > 0;
  }

  /** Asks the server again now and resolves with the fresh list. */
  check(): Promise<ServiceName[]> {
    // Callers that ask while a check is running share its answer.
    this.inFlight ??= firstValueFrom(this.health.fetchUnavailableServices()).then((found) => {
      this.inFlight = null;
      if (!sameServices(this.unavailable.value, found)) this.unavailable.next(found);
      return found;
    });
    return this.inFlight;
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
