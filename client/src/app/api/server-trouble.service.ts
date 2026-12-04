import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Where the interceptor says that a call failed in a way that points at the server rather
 * than at the request: no answer at all, or a 5xx. ServiceStatusService listens.
 * A service of its own because the two cannot know each other directly: the status service
 * makes HTTP calls, and every HTTP call goes through the interceptor.
 */
@Injectable({ providedIn: 'root' })
export class ServerTroubleService {
  private readonly reports = new Subject<void>();
  readonly reports$ = this.reports.asObservable();

  report(): void {
    this.reports.next();
  }
}
