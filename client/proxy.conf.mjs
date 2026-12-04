import { API_PORT, answered } from './scripts/env.mjs';

// The browser only ever talks to the dev server's origin; /api is forwarded to Express.
// Same origin means the session cookie works with no CORS setup.
const target = `http://localhost:${API_PORT}`;

// A page left open from the last run reloads the moment the dev server is back, a second or
// so before the API is. Its /api requests are held until the API answers (or ten seconds are
// up) rather than failed, so that page does not report an outage for a start-up that went
// fine. After start-up this passes straight on, so an API that stops later still shows up.
const apiAnswered = answered(`${target}/api/health`, 10_000);

export default {
  '/api': {
    target,
    // Returning nothing means "do not bypass": the request goes on to the API.
    bypass: async () => {
      await apiAnswered;
    },
  },
};
