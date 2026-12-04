import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { Observable, combineLatest, filter, finalize, map, startWith } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ServiceStatusService } from '../status/service-status.service';

/** The frame around every page: header and navigation. The pages go in its <router-outlet>. */
@Component({
  selector: 'app-layout',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  confirmingLogout = false;
  loggingOut = false;

  /**
   * What to say while AuthGuard holds a navigation because it does not know yet who is
   * signed in. Null the rest of the time: the page itself is on screen then.
   */
  readonly held$: Observable<string | null>;

  constructor(
    readonly auth: AuthService,
    readonly services: ServiceStatusService,
    private readonly router: Router,
    private readonly location: Location,
  ) {
    const navigating$ = this.router.events.pipe(
      filter(
        (event) =>
          event instanceof NavigationStart ||
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError,
      ),
      map((event) => event instanceof NavigationStart),
      // Until the first page is on screen, the app is on its way to one.
      startWith(!this.router.navigated),
    );
    this.held$ = combineLatest([navigating$, this.auth.state$]).pipe(
      map(([navigating, state]) => {
        if (!navigating) return null;
        if (state.sessionPending) return 'Waiting for the server…';
        return state.status === 'loading' ? 'Loading…' : null;
      }),
    );
  }

  /**
   * The address of the page's main content. Not a bare "#main": with <base href="/"> in
   * index.html, that would be a link to the home page.
   */
  get skipLink(): string {
    return `${this.location.path()}#main`;
  }

  /** Leaves whatever page is open for the home page, then asks. Nothing is sent yet. */
  onLogoutClick(): void {
    void this.router.navigateByUrl('/').then(() => (this.confirmingLogout = true));
  }

  onConfirmLogout(): void {
    this.loggingOut = true;
    this.auth
      .logout()
      .pipe(
        finalize(() => {
          this.loggingOut = false;
          this.confirmingLogout = false;
        }),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        // Still signed in. The outage notice says why, if a service is down.
        error: () => undefined,
      });
  }
}
