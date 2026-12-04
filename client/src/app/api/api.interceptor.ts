import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiError } from './api-error';
import { HEALTH_URL } from './health-api.service';
import { ServerTroubleService } from './server-trouble.service';

/** The shape of every error body the API sends. */
interface ErrorBody {
  error?: { code?: string; fields?: Record<string, string> };
}

/**
 * Every API call passes through here. A failed one comes out as an ApiError, so pages only
 * ever see the server's error code, and a failure that points at the server is reported.
 */
@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  constructor(private readonly trouble: ServerTroubleService) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // The health check reads its own answer, failed or not: a 503 still carries the report.
    if (request.url === HEALTH_URL) return next.handle(request);

    return next.handle(request).pipe(
      catchError((response: unknown) => {
        // Status 0 is HttpClient's way of saying the request got no answer at all.
        const status = response instanceof HttpErrorResponse ? response.status : 0;
        if (status === 0) {
          this.trouble.report();
          return throwError(() => new ApiError(0, 'network'));
        }
        if (status >= 500) this.trouble.report();
        const body = (response as HttpErrorResponse).error as ErrorBody | string | null;
        const error = typeof body === 'object' ? body?.error : undefined;
        return throwError(() => new ApiError(status, error?.code ?? 'unknown', error?.fields));
      }),
    );
  }
}
