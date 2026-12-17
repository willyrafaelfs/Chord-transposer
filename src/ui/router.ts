// Router hash sederhana (#/, #/song/:id, #/setlists, ...). Lihat tabel routing di docs/02-ARSITEKTUR.md.

export type RouteParams = Record<string, string>;

/** Satu layar yang sedang tampil. `destroy` dipanggil saat pindah layar (bersihkan timer/listener). */
export interface Screen {
  element: HTMLElement;
  destroy?: () => void;
}

export type Route =
  | { pattern: string; render: (params: RouteParams) => Screen }
  | { pattern: string; redirect: string };

function segments(path: string): string[] {
  return path.split('/').filter((s) => s !== '');
}

/** `#/song/1` → `/song/1`; hash kosong → `/`. */
export function pathFromHash(hash: string): string {
  const path = hash.replace(/^#/, '');
  return `/${segments(path).join('/')}`;
}

/** Cocokkan path dengan pola seperti `/song/:id`. Hasil: parameter, atau `null` kalau tidak cocok. */
export function matchRoute(pattern: string, path: string): RouteParams | null {
  const expected = segments(pattern);
  const actual = segments(path);
  if (expected.length !== actual.length) return null;

  const params: RouteParams = {};
  for (let i = 0; i < expected.length; i++) {
    const part = expected[i];
    if (part.startsWith(':')) {
      try {
        params[part.slice(1)] = decodeURIComponent(actual[i]);
      } catch {
        return null;
      }
    } else if (part !== actual[i]) {
      return null;
    }
  }
  return params;
}

/** Pindah ke path baru (menambah riwayat browser). */
export function navigate(path: string): void {
  window.location.hash = `#${path}`;
}

/** Ganti path tanpa menambah riwayat (dipakai untuk redirect). */
export function replacePath(path: string): void {
  window.location.replace(`#${path}`);
}

/**
 * Jalankan router: render layar yang cocok ke `root` setiap hash berubah.
 * Mengembalikan fungsi untuk menghentikan router.
 */
export function startRouter(
  root: HTMLElement,
  routes: readonly Route[],
  notFound: (path: string) => Screen,
): () => void {
  let current: Screen | null = null;

  const show = (screen: Screen): void => {
    current?.destroy?.();
    current = screen;
    root.replaceChildren(screen.element);
    window.scrollTo(0, 0);
  };

  const handle = (): void => {
    const path = pathFromHash(window.location.hash);
    for (const route of routes) {
      const params = matchRoute(route.pattern, path);
      if (!params) continue;
      if ('redirect' in route) {
        replacePath(route.redirect);
        return;
      }
      show(route.render(params));
      return;
    }
    show(notFound(path));
  };

  window.addEventListener('hashchange', handle);
  handle();
  return () => {
    window.removeEventListener('hashchange', handle);
    current?.destroy?.();
  };
}
