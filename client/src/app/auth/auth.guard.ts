import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  GuardResult,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { Observable, first, map } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Guards the routes that need a signed-in user. This is a convenience for the visitor;
 * the real access check is on the server (requireUser).
 */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  canActivate(_route: ActivatedRouteSnapshot, target: RouterStateSnapshot): Observable<GuardResult> {
    return this.auth.state$.pipe(
      // Wait for an answer about the session. While nobody can give one because a service is
      // down, the navigation is held: the session is checked again when the service is back,
      // and a signed-in visitor then gets this page. LayoutComponent says so meanwhile.
      first((state) => state.status === 'ready' && !state.sessionPending),
      map((state) =>
        state.user
          ? true
          : // Arrived signed out: remember where the visitor was headed so login can send them back.
            new RedirectCommand(this.router.parseUrl('/login'), {
              replaceUrl: true,
              state: { from: target.url },
            }),
      ),
    );
  }
}
