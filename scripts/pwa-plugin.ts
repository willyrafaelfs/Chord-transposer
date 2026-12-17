// Plugin Vite: setelah build selesai (termasuk salinan public/), tulis dist/sw.js berisi
// daftar semua file di dist/ untuk disimpan offline. Hanya jalan saat `vite build`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { cacheVersion, precacheList, serviceWorkerSource } from './service-worker.ts';

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

export function serviceWorkerPlugin(): Plugin {
  let outDir = '';
  return {
    name: 'chord-transposer:service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const paths = listFiles(outDir).map((path) => relative(outDir, path).replaceAll('\\', '/'));
      const urls = precacheList(paths);
      const files = paths
        .filter((path) => urls.includes(path === 'index.html' ? './' : `./${path}`))
        .map((path) => ({ path, bytes: readFileSync(join(outDir, path)) }));
      writeFileSync(join(outDir, 'sw.js'), serviceWorkerSource(cacheVersion(files), urls));
      console.log(`sw.js: ${urls.length} file disimpan untuk offline`);
    },
  };
}
