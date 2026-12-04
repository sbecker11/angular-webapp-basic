import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { render } from '@testing-library/angular';
import { vi } from 'vitest';
import type { User } from '../app/api/auth-api.service';
import { AppComponent } from '../app/app.component';
import { AppModule } from '../app/app.module';

export const alice: User = {
  id: 'user-1',
  email: 'alice@example.test',
  displayName: 'Alice Example',
  passwordHint: null,
  createdAt: '2026-01-15T12:00:00.000Z',
};

type Reply = { status: number; body?: unknown };
type Handler = Reply | ((body: unknown) => Reply);

/** What GET /api/health answers: all is well, or the database is down. */
export function health(down?: 'database'): Reply {
  return {
    status: down ? 503 : 200,
    body: { status: down ? 'degraded' : 'ok', services: { database: down ? 'down' : 'up' } },
  };
}

/**
 * Replaces fetch with a scripted server. Keys look like "POST /api/auth/login".
 * Anything not listed answers 404, except the two calls every page makes on load,
 * which default to "signed out" and "every service is up".
 * A handler that throws stands for a request that got no answer at all.
 *
 * HttpClient sends its requests with fetch, so this is all it takes: the interceptor and the
 * services run for real, and nothing in the tests knows that the app is written in Angular.
 */
export function mockApi(routes: Record<string, Handler> = {}) {
  const all: Record<string, Handler> = {
    'GET /api/me': { status: 401, body: { error: { code: 'unauthenticated' } } },
    'GET /api/health': health(),
    ...routes,
  };
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const handler = all[`${init?.method ?? 'GET'} ${url}`] ?? {
      status: 404,
      body: { error: { code: 'not_found' } },
    };
    const requestBody: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const reply = typeof handler === 'function' ? handler(requestBody) : handler;
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Checks the app that renderApp put on the page for changes to draw. */
let detectChanges: () => void = () => undefined;

/**
 * Mounts the whole app at a URL, as main.ts does but with a router that keeps its address
 * in memory.
 */
export async function renderApp(path: string) {
  const view = await render(AppComponent, { imports: [AppModule], excludeComponentDeclaration: true });
  detectChanges = view.detectChanges;
  // As in the browser: the page is redrawn whenever zone.js sees the app finish some work,
  // not only after the events a test sends.
  view.fixture.autoDetectChanges(true);
  // Not waited for: AuthGuard holds the way to a protected page until it knows who is signed
  // in, which during an outage is not until the test ends the outage.
  void TestBed.inject(Router).navigateByUrl(path);
  return view;
}

/**
 * Runs something that changes the app from outside it, such as moving a fake clock forward,
 * and then has the app redraw. Events sent through Testing Library do that by themselves;
 * a timer that a fake clock fires does not, because zone.js never sees it.
 */
export function act(action: () => PromiseLike<unknown>): Promise<void>;
export function act(action: () => unknown): void;
export function act(action: () => unknown): Promise<void> | void {
  const result = action();
  // Not `instanceof Promise`: zone.js replaces Promise, and a promise made outside the app,
  // such as the fake clock's, is not one of its own.
  if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
    return Promise.resolve(result).then(() => detectChanges());
  }
  detectChanges();
}
