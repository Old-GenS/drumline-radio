import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { execSync } from 'node:child_process';
import { defineConfig, type Plugin } from 'vite';
import { cacheVersion, precacheList } from './src/pwa/precache.ts';

// GitHub Pages serves the site under /drumline-radio/. Cloudflare Pages (which sets CF_PAGES) and
// other hosts at a domain root use /. BASE_PATH overrides both.
const base = process.env.BASE_PATH ?? (process.env.CF_PAGES ? '/' : '/drumline-radio/');

// The build stamp shown in the info panel: the commit Cloudflare or GitHub built, or the local one.
function commitId(): string {
  const fromHost = process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (fromHost) return fromHost.slice(0, 7);
  try {
    return String(execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })).trim();
  } catch {
    return 'dev';
  }
}

function filesUnder(dir: string, base: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(
    (entry: { name: string; isDirectory(): boolean }) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return filesUnder(full, base);
      return [relative(base, full).split(sep).join('/')];
    },
  );
}

// The service worker can't be hashed like other assets, so the build writes its precache list
// and cache version into the template before emitting it.
function serviceWorker(): Plugin {
  let root = '';
  let precached: string[] = [];

  return {
    name: 'drumline-radio-sw',
    apply: 'build',
    // After Vite's own plugins, so the bundle no longer holds the empty JavaScript chunks Vite
    // drops for CSS-only shared code. Listing one of those (it is never written) made every
    // service worker install fail with a 404 once the holiday page shared code with the radio.
    enforce: 'post',
    configResolved(config) {
      root = config.root;
    },
    generateBundle(_options, bundle) {
      const template = readFileSync(join(root, 'src/pwa/sw.js'), 'utf8');
      const publicDir = join(root, 'public');
      const publicFiles = existsSync(publicDir) ? filesUnder(publicDir, publicDir) : [];
      // The radio and the holiday player open offline; the instrument page does not.
      // The holiday page is cached under its own address, xmas/: Cloudflare redirects xmas/index.html
      // there, and a stored redirect can't answer a page load.
      const pages = ['index.html', 'xmas/'];
      const files = Object.keys(bundle).filter((file) => file !== 'instruments.html');
      // A carol's full-size backdrop is loaded and cached on demand by the holiday player, not
      // precached: 19 backdrops are 2.6 MB, half the install, for art the radio never shows. The
      // small list thumbnails and the sprites stay precached.
      const precachedPublic = publicFiles.filter((file) => !/^xmas\/[^/]+\.jpe?g$/i.test(file));
      precached = precacheList([...files, ...pages], precachedPublic);
      const list = precached;
      // Hash the template and public file contents too, so a change to either gives a new cache.
      const contents = publicFiles.map((file) => readFileSync(join(publicDir, file)).toString('base64'));
      const version = cacheVersion([...list, template, ...contents]);
      const source = template
        .replace('__PRECACHE__', () => JSON.stringify(list))
        .replace('__VERSION__', () => JSON.stringify(version));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
    // A service worker whose list names a file the build did not write fails to install on every
    // device, which leaves installed apps stuck on an old or broken copy. Fail the build instead.
    writeBundle(options) {
      const dir = options.dir ?? join(root, 'dist');
      const missing = precached.filter((file) => file !== './' && !existsSync(join(dir, file)));
      if (missing.length > 0) {
        throw new Error(`sw.js would precache files the build did not write: ${missing.join(', ')}`);
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [serviceWorker()],
  // Three pages: the radio, the holiday player (xmas/), and the instrument page (instruments.html),
  // which the radio doesn't link.
  build: {
    rolldownOptions: {
      input: { main: 'index.html', xmas: 'xmas/index.html', instruments: 'instruments.html' },
    },
  },
  define: {
    __BUILD_COMMIT__: JSON.stringify(commitId()),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
});
