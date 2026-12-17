// PWA check: confirms the page is installable, the service worker caches the app, and the app and
// the holiday player (xmas/) still load and play with the network switched off.
//   node tools/browser/offline.mjs [url]
// Works on a local `vite preview` or the live site.
import { DEFAULT_URL, openEdge, sleep } from './cdp.mjs';

const [url = DEFAULT_URL] = process.argv.slice(2);
const page = await openEdge();
await page.viewport(412, 760, 2);
await page.goto(url, 2500);

// Wait for the worker to finish activating (up to 15 s): a slow machine can catch it mid-step.
const sw = await page.ev(`navigator.serviceWorker.ready.then((r) => new Promise((done) => {
  const worker = r.active;
  if (!worker || worker.state === 'activated') return done(worker?.state ?? 'none');
  const timer = setTimeout(() => done(worker.state), 15000);
  worker.addEventListener('statechange', () => {
    if (worker.state === 'activated') { clearTimeout(timer); done('activated'); }
  });
}))`);
const cache = await page.ev(`caches.keys().then(async (k) => ({ name: k[0], files: k[0] ? (await (await caches.open(k[0])).keys()).length : 0 }))`);
const install = (await page.send('Page.getInstallabilityErrors')).result.installabilityErrors;
console.log('service worker:', sw);
console.log('cache:', cache.name, `${cache.files} files`);
console.log('installable:', install.length === 0 ? 'yes' : JSON.stringify(install));

// The holiday backdrops are cached on demand, not precached: open the holiday player once while
// online so the worker stores the first carol's backdrop before the network is switched off.
await page.goto(new URL('xmas/', url).href, 2500);
await sleep(1500);
await page.goto(url, 1500);

await page.send('Network.enable');
await page.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await page.send('Page.reload', {});
await sleep(2500);
const offline = await page.ev(`({ stations: document.querySelectorAll('.station').length, title: document.querySelector('#title').textContent })`);
await page.ev(`document.querySelector('#play').click()`);
await sleep(1500);
const playing = await page.ev(`document.querySelector('#play').getAttribute('aria-label') === 'Pause'`);
console.log(`offline: ${offline.stations} stations, "${offline.title}", playing: ${playing}`);

await page.goto(new URL('xmas/', url).href, 2500);
const holiday = await page.ev(
  `caches.keys().then(async (k) => ({ title: document.querySelector('#xmas-title')?.textContent ?? null, backdrops: (await (await caches.open(k[0])).keys()).filter((r) => /\\/xmas\\/[^/]+\\.jpg$/.test(r.url)).length }))`,
);
await page.ev(`document.querySelector('#xmas-play')?.click()`);
await sleep(1500);
const holidayPlaying = await page.ev(`document.querySelector('#xmas')?.dataset.playing === 'true'`);
console.log(`offline holiday player: "${holiday.title}", ${holiday.backdrops} backdrops cached, playing: ${holidayPlaying}`);
const ok =
  sw === 'activated' && install.length === 0 && offline.stations > 0 && playing && holiday.title !== null && holiday.backdrops > 0 && holidayPlaying;
console.log(ok ? 'ok' : 'FAIL');
await page.close();
process.exit(ok ? 0 : 1);
