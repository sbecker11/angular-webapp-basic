# CLAUDE.md — angular-webapp-basic

Instructions for any AI agent working in this repository. Read this before changing code.

## What this is

react-webapp-basic with the client written in Angular: register, log in, profile, change
password. It is the Angular half of a migration template: the two projects are meant to be
read side by side, file by file. **Keep them in step.** A behaviour or wording change made
here belongs in react-webapp-basic too, and the other way round; say so in the change if you
only made one. Keep it simple: do not add options, settings or abstractions the task did not
ask for.

- `client/` — Angular 22 + TypeScript, built with the Angular CLI (`@angular/build`).
- `server/` — Express 5 + TypeScript. JSON API under `/api`. It is react-webapp-basic's
  server; only names, ports and the cookie name differ.
- PostgreSQL 16 runs from `docker-compose.yml`, on host port 5434.
- Ports are deliberately not the usual defaults (web 4202, API 3004, PostgreSQL 5434), and
  the Compose project and databases have their own names (`angular_basic`,
  `angular_basic_test`), so this app runs side by side with react-webapp-basic (5175, 3002,
  5433), react-webapp-plus (5173, 3000, 5432) and an Angular app on 4200. Do not move them
  back to the defaults. The session cookie is named `angular_basic_sid` for the same reason:
  cookies ignore the port.
- One `.env` at the root configures both sides. `.env.example` documents every variable.
  `client/scripts/env.mjs` reads it for the ports only.

## The Angular style is deliberate

The client is written the way existing Angular apps are, because it stands for the app being
migrated. Do not modernise it unless asked:

- NgModules: every component has `standalone: false` and is declared in `app.module.ts`.
- Zone.js change detection (`provideZoneChangeDetection()`), no signals.
- State lives in `providedIn: 'root'` services as RxJS `BehaviorSubject`s; templates read it
  with the `async` pipe.
- Reactive Forms, class `HttpInterceptor` (`withInterceptorsFromDi()`), class `CanActivate`
  guard, `*ngIf` / `*ngFor`, constructor injection, `name.component.ts` file names.
- **Every component sets `changeDetection: ChangeDetectionStrategy.Eager`.** Angular 22's
  default is OnPush; without this line a component stops redrawing when a service changes.
- `"useDefineForClassFields": false` in `client/tsconfig.json` is what lets a field
  initializer use a constructor-injected service (`readonly form = this.fb...`). Keep it.

## Commands

Run from the repository root.

| Command | What it does |
|---|---|
| `npm run db:up` | Start PostgreSQL, wait until healthy |
| `npm run db:down` | Stop PostgreSQL (data is kept) |
| `npm run dev` | Check the ports, start PostgreSQL (both in `predev`), then API (port 3004) and web app (port 4202) with reload, then open the app in the browser once the API answers and the first build is served (`BROWSER=none` to skip; `client/scripts/dev.mjs`). `client/proxy.conf.mjs` holds `/api` requests until the API first answers, so a page left open from the last run does not report an outage |
| `npm run dev:stop` | Stop the API and web app that `npm run dev` started, from any terminal. PostgreSQL keeps running |
| `npm run stop` | Stop everything from any terminal: the dev servers and PostgreSQL. Data is kept |
| `npm run list-users` | Print every user's id, name, email and creation date in the terminal |
| `npm run delete-user-email -- someone@example.com` | Delete the user with that email, and their sessions. No confirmation, no undo |
| `npm run force-password -- someone@example.com "new password" "hint"` | Set that user's password without the current one, for someone who forgot theirs. The hint is optional; without one the old hint is cleared. Signs them out everywhere. No confirmation, no undo. npm repeats the command, password included, on screen: add `-s` (`npm run -s force-password -- …`) to stop that |
| `npm run health-check` | Say which back-end services are up (API server, database), and how to start the rest. Exit code 1 if any is down |
| `npm test` | Server tests (need PostgreSQL running; `npm test` checks first with `server/test/check-database.ts` and stops with one line if it is not; `globalSetup.ts` does the same when Vitest is started directly), then client tests (`ng test`), each followed by a coverage report |
| `npm run typecheck` | Type-check both packages. The client runs `ngc`, which also checks the templates, then `tsc` for the specs |
| `npm run build` | Production build of both packages |

A change is not done until `npm run typecheck` and `npm test` both pass.

Node must be 22.22.3 or newer; the Angular CLI refuses older versions.

## How to work here

1. **Spec first.** For any new feature, write a short spec (behaviour, acceptance criteria,
   what is out of scope) and get it agreed before writing code.
2. **Test with the change.** Each acceptance criterion becomes a test, added in the same
   change as the code.
3. **Never weaken a test to make it pass.** Fix the code, or stop and explain why the test is
   wrong. Do not delete, skip or loosen assertions without saying so.
4. **Keep diffs small and in scope.** Do not refactor, rename or reformat things the task did
   not ask for.
5. **No new dependency without a reason** stated in the change description.

## Architecture rules

Server request path: `http/*Routes.ts` → `services/auth.ts` → `repos/*.ts` → PostgreSQL.

- **Routes** parse input with a zod schema (`http/validation.ts`) and shape the response. No
  business rules, no SQL.
- **Services** hold every business rule. They receive the pool and config as arguments; they
  never read `process.env`.
- **Repos** are the only place SQL lives. Always use `$1` parameters, never string-built SQL.
- **`server.ts`** is the only file that reads the environment and wires real dependencies.
  `app.ts` builds the app from whatever it is given, which is how tests build it too.

Client (`client/src/app`): `pages/` and `components/` draw; `auth/`, `status/` and `api/`
services hold state and talk to the server. Components do not call `HttpClient`: they call
`AuthService`, which calls `AuthApiService`. Every request passes `api/api.interceptor.ts`,
which turns a failed one into an `ApiError` and reports server trouble to
`ServerTroubleService` (which makes `ServiceStatusService` check `/api/health` at once).

## Conventions

- **The server sends error codes, not messages.** Errors are
  `{ "error": { "code": "snake_case_code", "fields"?: {...} } }`, thrown as `AppError`. For a
  new code, add its wording to `client/src/app/lib/messages.ts`.
- **CSS uses the tokens** in `client/src/styles/tokens.css` (`var(--color-…)`,
  `var(--space-…)`). No raw colours or pixel spacing in `global.css`. The app is dark only,
  on purpose: do not add a light theme or a theme setting unless asked. All CSS is global, as
  in the React project; components have no styles of their own.
- **A new component's selector goes in the `display: contents` rule** at the top of
  `global.css`. Angular leaves each component's own element (`<app-form-field>`) in the page;
  that rule keeps those elements out of the layout, so the rest of the CSS is the React
  project's, unchanged. A component missed there breaks flex and grid layouts around it.
- **Do not name an input after an HTML attribute** (`role`, `title`, `id`). Written as a
  plain attribute it also lands on the component's host element: an `<app-modal role="…">`
  became a second dialog for screen readers. That is why Modal's inputs are `dialogRole` and
  `heading`.
- **Writes that must succeed or fail together** go in `withTransaction` (`server/src/db.ts`).
  Saving the profile is the example: the update and the sign-out of other devices.
- **Migrations are append-only.** Never edit a file in `server/migrations/` that has been
  applied; add `V002__what_it_does.sql`. The API applies pending migrations when it starts.
- **Every button that calls the API is disabled during an outage.** Give it
  `[disabled]="... || (services.down$ | async)"` with `ServiceStatusService` injected as
  `services` (`client/src/app/status/service-status.service.ts`). A new back-end service gets
  a probe in `createHealthCheck` (`server/src/server.ts`), a name in `SERVICE_NAMES`
  (`client/src/app/api/health-api.service.ts`) and its wording in
  `components/service-status-notice.component.ts`. `npm run health-check`
  (`server/src/cli/health-check.ts`) needs the same probe, plus a name and a start hint.
- **Forms** are Reactive Forms drawn with `<app-form-field>`, which takes the `FormControl`
  and keeps labels, hints and errors accessible. The rules are plain functions in
  `lib/validation.ts` (identical to the React project's); `rule()` and `ruleWith()` in
  `lib/validators.ts` turn them into validators whose error is `{ message }`. The Log in,
  Profile and Change password forms validate as you type: every field that is empty or wrong
  shows its message from the first draw (no "touched" checks), and the submit button is
  `[disabled]` while `form.invalid`. `onSubmit` checks again, for the Enter key. A rule that
  looks at another field (`ruleWith`) must be re-run when that field changes: see the
  `valueChanges` subscription in `change-password.component.ts`. An error that only the
  server can find (an email already taken) is kept beside the value it was about
  (`notRefused` in `profile.component.ts`). Register still validates when its button is
  pressed, and passes its messages to the field's `error` input.
  `<app-form-field>` also gives every `type="password"` field its show/hide eye button; do
  not build a password input without it.
- **Dialogs** are built on `components/modal.component.ts`, which handles focus, Tab and
  Escape. The body is projected content; buttons are projected with the `modalAction`
  attribute. `<app-confirm-dialog>` asks a yes-or-no question; `<app-password-dialog>` asks
  for the current password. Mark the element that should take focus with `data-autofocus`.
- **Log out and Change password ask over the home page.** Both go to `/` first and open their
  question only when that navigation has finished. A question that outlives its page cannot
  be kept in that page's component: Log out keeps it in `LayoutComponent`, Change password in
  `auth/password-change.service.ts`, which sends the change and reports the result, done or
  refused, in a dialog on the home page (`password-change-dialogs.component`). Neither ever
  returns to the page it started from.
- **Links to a place on the same page need the path.** `index.html` has `<base href="/">`, so
  `href="#main"` would point at the home page; the skip link uses `skipLink` in
  `layout.component.ts`.
- **The README shows the pages** with the screenshots in `docs/screenshots/` (880 pixels wide,
  at double density, with a made-up account). A change to how a page looks means taking that
  page's screenshot again.
- **Client validation mirrors the server** (`client/src/app/lib/validation.ts` and
  `server/src/http/validation.ts`). Change both together; the server is the authority.
- **Unsubscribe what you subscribe.** A component that calls `subscribe` keeps the
  `Subscription` and ends it in `ngOnDestroy`. Prefer the `async` pipe, which does it for you.

## Security invariants — do not regress

1. Passwords are stored only as scrypt hashes (`security/passwords.ts`).
2. Session tokens are stored only as SHA-256 hashes; the raw value exists only in the cookie.
3. The session cookie is `httpOnly`, `sameSite=lax`, and `secure` in production.
4. Login gives one error for unknown email and wrong password. (The hint lookup in item 8 is
   a deliberate exception to what this protects: it gives away emails that have a hint.)
5. The `User` object sent to the client never contains `password_hash`.
6. Never log passwords, tokens, or request bodies from `/api/auth` or `PATCH /api/me`.
7. Changing the name or the email (profile page) or the password (change-password page) needs
   the current password and saves nothing if it is wrong. A session alone must never be enough.
   The rule lives in `updateProfile` (`services/auth.ts`), not in the page's dialog; sending
   the saved name back unchanged is not a change. A new email or password also signs out every
   other session; a new name does not. The one way around the current password is the
   `force-password` terminal command (`forcePassword` in `services/auth.ts`): it is not on the
   service object the routes get, and no route may ever call it. It keeps every other rule
   (password length, hint rules, hash only) and ends all of that user's sessions.
8. The password hint (`users.password_hint`) is plain text, so `hintFor` (`services/auth.ts`)
   refuses one that contains its password. It is written only together with a password: at
   registration, or with a new password, which replaces the old hint or clears it. It is in
   the `User` object, which only its signed-in owner receives, and it is given to the login
   page before sign-in by `POST /api/auth/password-hint` (`passwordHintForEmail`), which
   takes the email in the body, never in the URL, answers `null` alike for an unknown email
   and for a user with no hint, sets no cookie, and sits behind the `/api/auth` rate limit.
   Keep all four of those. Never put the hint in a failed login's answer. Never log it.

Items 1, 2, 4, 5, 7 and 8 each have a test in `server/test/auth.test.ts`, which also checks the
cookie is `httpOnly`. If you change one deliberately, change its test in the same commit and
say why.

## Testing

- **Server:** Vitest + supertest against a real PostgreSQL database (`angular_basic_test`).
  Nothing is faked — see `server/test/helpers.ts` — except that `ctx.outage.database = true`
  makes the health check report the database as down. Tests empty the tables before each case.
- **Client:** `ng test` (Vitest in jsdom, through `@angular/build:unit-test`) with Angular
  Testing Library. `src/test/helpers.ts` mounts the whole app at a URL (`await renderApp`)
  with a scripted `fetch`: `HttpClient` sends its requests with `fetch`, so the interceptor
  and every service run for real. Query by role and label, as a user would.
  `'GET /api/health': health('database')` scripts an outage; a handler that throws is a
  request that got no answer. `src/app/service-status.spec.ts` covers the outage dialog.
- **The client tests are the React project's tests**, and are the check that the two apps
  behave alike. Keep a test's body free of Angular (no `TestBed`, no component classes, no
  injected services) so it can run against either client. The differences are confined to:
  imports from `@testing-library/angular`; `await renderApp(...)`; `fireEvent.input(...)`
  where React's has `fireEvent.change(...)`; `act` imported from `test/helpers` (it runs the
  action, waits for it if it returns a promise, such as a fake-timer advance, and then
  redraws); and `findBy…` where a guarded page arrives a moment after the navigation.
- **Timers:** tests that use fake timers advance them inside `act(() =>
  vi.advanceTimersByTimeAsync(ms))`. Under zone.js that promise is not an `instanceof
  Promise`, which is why `act` looks for a `then` method instead.
- **Coverage:** `ng test --coverage` (`@vitest/coverage-v8`), set up in `client/angular.json`;
  the server's is in `server/vitest.config.ts`. `coverage/index.html` in each half has every
  file. Files no test loads count as 0%, so entry points (`server.ts`, `main.ts`, the CLI
  scripts) pull the totals down. There is no threshold, so coverage never fails a run.

## Known gaps (not bugs — decide before building on them)

- The login page shows a password hint to anyone who types its email (asked for on purpose).
  So the lookup tells a stranger that an email is registered, when it has a hint, and gives
  them the hint to guess from; the rate limit (100 requests per 15 minutes per address, shared
  with login) only slows that down. Users with no hint are not given away.
- A session can read the account's password hint. Someone holding a borrowed or stolen
  session still cannot change anything without the password, but the hint may help them
  guess it. That is the cost of showing the hint to its owner.
- No password reset in the app, and neither sign-up nor an email change verifies the address.
  A forgotten password is only recoverable by someone with a terminal and the database:
  `npm run force-password`. A typo in a new email is only recoverable while the user still
  knows the password.
- `list-users` prints ids and emails to the terminal, `delete-user-email` deletes without
  asking, and `force-password` replaces a password without asking and takes it on the command
  line, where it stays in the shell history. All three act on the database named in `.env`:
  fine locally, think before pointing them at real data.
- English only; text is written directly in the templates.
- Dark theme only; there is no light theme and no theme setting.
- The API survives the database going away, but it still will not start without it.
- `dev` and `db:up` run `check-ports` first (`server/src/cli/portCheck.ts`) and start nothing if
  another container or program holds a port they need. It asks Docker, then `lsof` and `ps`;
  where one is missing it reports less, never blocks more.
- `dev:stop` and `stop` find the dev servers with `lsof` and `ps`, so they are macOS and Linux
  only. `server/src/cli/processTree.ts` decides what gets stopped: only processes running from
  this folder, and never a shell or the program that launched `npm run dev`. Keep it that way.
- The page cannot tell a stopped API server from a stopped Angular dev server or a lost
  network connection: all three show as "API server".
- `*ngIf` and `*ngFor` are deprecated since Angular 20 in favour of `@if` and `@for`. They are
  used here on purpose (see "The Angular style is deliberate") and work on Angular 22; a later
  major may remove them.
- Rate limiting is in-memory, so it is per process.
- Migrations run when the API starts, which suits one server process, not several.
- No production serving of the client build, no CI pipeline, no deployment config.

The React version of this app is react-webapp-basic; the file-by-file mapping between the two
is in `README.md` under "Migrating to React". The fuller sibling, react-webapp-plus, has
password reset by email, Sign in with Google, two languages, and Docker images.
