// Pembuat service worker untuk build produksi (dipakai scripts/pwa-plugin.ts).
// Fungsi murni tanpa API Node supaya bisa diuji di tests/service-worker.test.ts.
//
// Strategi: semua file hasil build disimpan (precache) saat service worker dipasang, lalu
// selalu dilayani dari cache → aplikasi terbuka tanpa internet. Versi baru: isi sw.js berubah
// (nama cache memuat hash isi semua file), browser memasang yang baru, cache lama dihapus,
// dan halaman memakai versi baru saat dibuka berikutnya.

export const CACHE_PREFIX = 'chord-transposer-';

const IGNORED_NAME = /(^|\/)\.[^/]*$/; // file tersembunyi: .DS_Store, .gitkeep

/** Ubah path relatif di dist/ jadi URL relatif terhadap sw.js; index.html jadi "./". */
export function precacheList(paths: readonly string[]): string[] {
  return paths
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path !== 'sw.js' && !IGNORED_NAME.test(path))
    .map((path) => (path === 'index.html' ? './' : `./${path}`))
    .sort();
}

export interface BuildFile {
  path: string;
  bytes: Uint8Array;
}

/** Hash FNV-1a 32-bit (hex 8 digit) dari nama + isi semua file, tidak tergantung urutan. */
export function cacheVersion(files: readonly BuildFile[]): string {
  let hash = 0x811c9dc5;
  const feed = (byte: number) => {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };
  const encoder = new TextEncoder();
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const file of sorted) {
    for (const byte of encoder.encode(`${file.path}\0`)) feed(byte);
    for (const byte of file.bytes) feed(byte);
    feed(0);
  }
  return hash.toString(16).padStart(8, '0');
}

export function serviceWorkerSource(version: string, urls: readonly string[]): string {
  return `// Dibuat otomatis saat build (scripts/service-worker.ts). Jangan diedit.
const CACHE = ${JSON.stringify(CACHE_PREFIX + version)};
const PRECACHE = ${JSON.stringify(urls)};
const INDEX = new URL('./', self.location).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(${JSON.stringify(CACHE_PREFIX)}) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Semua layar memakai satu index.html (routing lewat #hash).
    event.respondWith(
      caches
        .open(CACHE)
        .then((cache) => cache.match(INDEX))
        .then((cached) => cached || fetch(request)),
    );
    return;
  }
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(request))
      .then((cached) => cached || fetch(request)),
  );
});
`;
}
