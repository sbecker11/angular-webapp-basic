import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * The shared root .env, with anything set in the shell taking priority. Read only to learn
 * ports: the Angular dev server has no .env support of its own, and the API reads the same
 * file for the same ports.
 */
export function rootEnv() {
  let file = {};
  try {
    file = parseEnv(readFileSync(new URL('../../.env', import.meta.url), 'utf8'));
  } catch {
    // No .env yet: the defaults apply.
  }
  return { ...file, ...process.env };
}

// The defaults are not the usual 4200 and 3000, so this app can run next to another Angular
// app, react-webapp-basic and react-webapp-plus.
const env = rootEnv();
export const WEB_PORT = Number(env.WEB_PORT || 4202);
export const API_PORT = Number(env.API_PORT || 3004);

/**
 * Resolves once something answers at `url`, or after `giveUpAfterMs`, whichever is first.
 * Any answer will do, even an error status.
 */
export async function answered(url, giveUpAfterMs) {
  const giveUpAt = Date.now() + giveUpAfterMs;
  while (Date.now() < giveUpAt) {
    try {
      await fetch(url, { signal: AbortSignal.timeout(1000) });
      return;
    } catch {
      await new Promise((wait) => setTimeout(wait, 250));
    }
  }
}
