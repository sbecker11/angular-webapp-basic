import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

/**
 * A back-end service the page can tell apart. 'api' is the API server itself (or whatever
 * proxies to it); the database is reported by the API in GET /api/health.
 */
export const SERVICE_NAMES = ['api', 'database'] as const;
export type ServiceName = (typeof SERVICE_NAMES)[number];

export const HEALTH_URL = '/api/health';

/** How long to wait for the health answer before treating the API as unreachable. */
const TIMEOUT_MS = 5000;

/** Reads the API's report. Anything that is not one means the API itself is down. */
function unavailableIn(data: unknown): ServiceName[] {
  const services =
    typeof data === 'object' && data !== null ? (data as { services?: unknown }).services : null;
  if (typeof services !== 'object' || services === null) return ['api'];
  const states = services as Record<string, unknown>;
  return SERVICE_NAMES.filter((name) => states[name] === 'down');
}

@Injectable({ providedIn: 'root' })
export class HealthApiService {
  constructor(private readonly http: HttpClient) {}

  /**
   * Asks the API which services are down. Never fails: no answer, or an answer that is not
   * the API's own report (a proxy's "502 Bad Gateway" page, say), means the API itself is
   * down, and then nothing is known about the database behind it.
   */
  fetchUnavailableServices(): Observable<ServiceName[]> {
    return this.http.get<unknown>(HEALTH_URL, { cache: 'no-store', timeout: TIMEOUT_MS }).pipe(
      // The API answers 503 while the database is down; the body still carries the report.
      catchError((response: unknown) =>
        of(response instanceof HttpErrorResponse ? (response.error as unknown) : null),
      ),
      map(unavailableIn),
    );
  }
}
