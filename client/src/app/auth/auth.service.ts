import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, distinctUntilChanged, map, tap } from 'rxjs';
import {
  AuthApiService,
  type ProfileChanges,
  type Registration,
  type User,
} from '../api/auth-api.service';
import { ServiceStatusService } from '../status/service-status.service';

export interface AuthState {
  /** 'loading' while a check for an existing session is running. */
  status: 'loading' | 'ready';
  user: User | null;
  /**
   * True while nobody can say who is signed in because a service is down, so `user` being
   * null does not mean "signed out". The session is asked for again when the service is back.
   */
  sessionPending: boolean;
}

/** Holds who is signed in. The session itself lives in an httpOnly cookie the page cannot read. */
@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  private readonly state = new BehaviorSubject<AuthState>({
    status: 'loading',
    user: null,
    sessionPending: false,
  });
  readonly state$ = this.state.asObservable();
  readonly user$ = this.state$.pipe(
    map((state) => state.user),
    distinctUntilChanged(),
  );
  /** False until the server has said, at least once, who is signed in. */
  private sessionKnown = false;
  private readonly subscription: Subscription;

  constructor(
    private readonly api: AuthApiService,
    private readonly services: ServiceStatusService,
  ) {
    this.loadSession();
    this.subscription = services.down$.subscribe((down) => this.onServicesChange(down));
  }

  /** The signed-in user right now, for code that is not a template. */
  get user(): User | null {
    return this.state.value.user;
  }

  register(input: Registration): Observable<void> {
    return this.api.register(input).pipe(map((user) => this.setUser(user)));
  }

  login(email: string, password: string): Observable<void> {
    return this.api.login({ email, password }).pipe(map((user) => this.setUser(user)));
  }

  logout(): Observable<void> {
    return this.api.logout().pipe(tap(() => this.setUser(null)));
  }

  updateProfile(changes: ProfileChanges): Observable<void> {
    return this.api.updateProfile(changes).pipe(map((user) => this.setUser(user)));
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  // Every caller has just heard from the server who is signed in, so the session is known.
  private setUser(user: User | null): void {
    this.sessionKnown = true;
    this.state.next({ status: 'ready', user, sessionPending: false });
  }

  private loadSession(): void {
    this.state.next({ status: 'loading', user: null, sessionPending: this.services.down });
    this.api.fetchCurrentUser().subscribe({
      next: (user) => this.setUser(user),
      // No answer about the session. Learn whether a service is down before the guard
      // decides where this visitor belongs.
      error: () =>
        void this.services.check().then(() => {
          if (this.sessionKnown) return;
          this.state.next({ status: 'ready', user: null, sessionPending: this.services.down });
        }),
    });
  }

  /**
   * A service went down or came back. While the session is still unknown, that decides
   * whether to keep waiting or to ask again. `status` and `sessionPending` change in one
   * step, so nobody listening ever sees "ready, nobody signed in, nothing down" in between
   * and sends a signed-in visitor to the login form.
   */
  private onServicesChange(down: boolean): void {
    if (this.sessionKnown) return;
    if (!down && this.state.value.status === 'ready') this.loadSession();
    else this.state.next({ ...this.state.value, sessionPending: down });
  }
}
