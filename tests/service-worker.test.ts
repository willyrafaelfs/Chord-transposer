import { describe, expect, it } from 'vitest';
import { cacheVersion, precacheList, serviceWorkerSource } from '../scripts/service-worker';

describe('precacheList', () => {
  it('index.html jadi "./", sw.js tidak ikut, urut, pakai garis miring', () => {
    expect(precacheList(['sw.js', 'assets\\index-b2.js', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png'])).toEqual([
      './',
      './assets/index-b2.js',
      './icons/icon-192.png',
      './manifest.webmanifest',
    ]);
  });

  it('file sistem (.DS_Store) tidak ikut', () => {
    expect(precacheList(['index.html', '.DS_Store', 'icons/.gitkeep'])).toEqual(['./']);
  });
});

describe('cacheVersion', () => {
  const enc = (text: string) => new TextEncoder().encode(text);

  it('stabil untuk isi yang sama, berubah kalau isi atau nama berubah', () => {
    const a = cacheVersion([{ path: 'a.js', bytes: enc('satu') }]);
    expect(a).toMatch(/^[0-9a-f]{8}$/);
    expect(cacheVersion([{ path: 'a.js', bytes: enc('satu') }])).toBe(a);
    expect(cacheVersion([{ path: 'a.js', bytes: enc('dua') }])).not.toBe(a);
    expect(cacheVersion([{ path: 'b.js', bytes: enc('satu') }])).not.toBe(a);
  });

  it('urutan masukan tidak berpengaruh', () => {
    const x = { path: 'x', bytes: enc('1') };
    const y = { path: 'y', bytes: enc('2') };
    expect(cacheVersion([x, y])).toBe(cacheVersion([y, x]));
  });
});

describe('serviceWorkerSource', () => {
  const source = serviceWorkerSource('abc12345', ['./', './assets/app.js']);

  it('JavaScript yang sah, berisi nama cache & daftar file', () => {
    expect(() => new Function(source)).not.toThrow();
    expect(source).toContain('"chord-transposer-abc12345"');
    expect(source).toContain('["./","./assets/app.js"]');
  });

  it('menangani install, activate, fetch', () => {
    for (const event of ['install', 'activate', 'fetch']) expect(source).toContain(`'${event}'`);
  });
});
