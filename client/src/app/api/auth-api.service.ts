import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { ApiError } from './api-error';

/** Mirrors the server's User (server/src/repos/users.ts). */
export interface User {
  id: string;
  email: string;
  displayName: string;
  /** The user's own reminder for their password, or null when they gave none. */
  passwordHint: string | null;
  createdAt: string;
}

interface UserResponse {
  user: User;
}

export interface Registration {
  email: string;
  password: string;
  /** Leave out for no hint. */
  passwordHint?: string;
  displayName: string;
}

export interface ProfileChanges {
  displayName: string;
  /** Leave out to keep the current email. */
  email?: string;
  /** Leave out to keep the current password. */
  newPassword?: string;
  /** Only with newPassword: the hint for it. Left out, the new password has no hint. */
  passwordHint?: string;
  /** Required by the server whenever email or newPassword is sent. */
  currentPassword?: string;
}

/** The typed API calls. Each returns a cold Observable: nothing is sent until it is subscribed to. */
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  constructor(private readonly http: HttpClient) {}

  /** The signed-in user, or null when there is no session. */
  fetchCurrentUser(): Observable<User | null> {
    return this.http.get<UserResponse>('/api/me').pipe(
      map((body) => body.user),
      catchError((error: unknown) =>
        error instanceof ApiError && error.status === 401 ? of(null) : throwError(() => error),
      ),
    );
  }

  register(input: Registration): Observable<User> {
    return this.http.post<UserResponse>('/api/auth/register', input).pipe(map((body) => body.user));
  }

  login(input: { email: string; password: string }): Observable<User> {
    return this.http.post<UserResponse>('/api/auth/login', input).pipe(map((body) => body.user));
  }

  /**
   * The password hint saved for this email, or null: nobody has the email, or its user saved
   * no hint (the server does not say which). For the login page, where nobody is signed in.
   */
  fetchPasswordHint(email: string): Observable<string | null> {
    return this.http
      .post<{ passwordHint: string | null }>('/api/auth/password-hint', { email })
      .pipe(map((body) => body.passwordHint));
  }

  logout(): Observable<void> {
    return this.http.post<void>('/api/auth/logout', null);
  }

  updateProfile(changes: ProfileChanges): Observable<User> {
    return this.http.patch<UserResponse>('/api/me', changes).pipe(map((body) => body.user));
  }
}
