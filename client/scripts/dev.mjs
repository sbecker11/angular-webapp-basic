// `npm run dev` for the web app: starts the Angular dev server on the port named in the root
// .env, and opens the app in the browser, but only once the API answers: opened any sooner,
// the first page would report the API as unavailable. If the API has not answered after ten
// seconds the page opens anyway, and says so itself. BROWSER=none switches the opening off.
import { spawn } from 'node:child_process';
import { API_PORT, WEB_PORT, answered } from './env.mjs';

const web = `http://localhost:${WEB_PORT}`;

// The proxy to the API is set in angular.json (proxy.conf.mjs).
const server = spawn('ng', ['serve', '--port', String(WEB_PORT)], { stdio: 'inherit' });
server.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));

if (process.env.BROWSER !== 'none') {
  await answered(`http://localhost:${API_PORT}/api/health`, 10_000);
  // The first build takes a few seconds; there is nothing to open before it is served.
  await answered(web, 60_000);
  const opener =
    process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  spawn(opener, [web], { stdio: 'ignore', detached: true })
    .on('error', () => console.log(`Open ${web} in your browser.`))
    .unref();
}
