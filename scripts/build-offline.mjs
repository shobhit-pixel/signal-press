import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

async function list(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const paths = await Promise.all(entries.map(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? list(path) : path;
  }));
  return paths.flat();
}

const base = process.argv[2] || '/';
if (!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(base)) throw new Error('Expected an absolute site directory ending in a slash.');
const html = await readFile('dist/index.html', 'utf8');
const assets = (await list('dist')).filter(path => !path.endsWith('/sw.js')).sort();
const hash = createHash('sha256');
for (const path of assets) hash.update(await readFile(path));
const prefix = `signal-press-${createHash('sha256').update(base).digest('hex').slice(0,8)}-`;
const cache = prefix + hash.digest('hex').slice(0,12);
await Promise.all(['studio','credits'].map(async page => {
  const { mkdir } = await import('node:fs/promises');
  await mkdir(`dist/${page}`, { recursive: true });
  await writeFile(`dist/${page}/index.html`, html);
}));
await writeFile('dist/404.html', html);
await writeFile('dist/sw.js', `
const CACHE = ${JSON.stringify(cache)};
const PREFIX = ${JSON.stringify(prefix)};
const BASE = ${JSON.stringify(base)};
const FILES = ${JSON.stringify([base+'studio/',base+'credits/', ...assets.map(path => base + path.slice(5))])};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(names => Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match(BASE + 'index.html'))));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(event.request)) || fetch(event.request)));
});`);
