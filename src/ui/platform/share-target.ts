// Menerima kiriman dari menu Bagikan Android (docs/09-TEMPEL-PINTAR.md §7).
// Fungsi murni, kecuali `consumeShare` yang membaca `location`.
import { cleanPastedSong } from '../../core/paste-cleaner';
import { normalizeSourceUrl } from '../../store/schema';

export interface SharedContent {
  title: string;
  text: string;
  url?: string;
}

export interface SharePlan {
  /** `song` = teks berisi chord; `link` = hanya link; `empty` = tidak ada yang bisa dipakai. */
  kind: 'song' | 'link' | 'empty';
  /** Terhadap draft lagu baru: `apply` langsung dipakai, `ask` tanya dulu, `keep` biarkan draft. */
  draft: 'apply' | 'ask' | 'keep';
}

/** Link di akhir baris: sendirian, atau sesudah judul halaman. */
const TRAILING_URL_RE = /(?:^|\s)(https?:\/\/\S+)$/i;

export function parseShareParams(search: string): SharedContent | null {
  const params = new URLSearchParams(search);
  const title = (params.get('share_title') ?? '').trim();
  let text = params.get('share_text') ?? '';
  let url = (params.get('share_url') ?? '').trim();
  if (!title && !text.trim() && !url) return null;

  // Chrome sering menaruh link di share_text, bukan share_url.
  const lines = text.split(/\r\n?|\n/);
  let last = lines.length - 1;
  while (last >= 0 && lines[last].trim() === '') last--;
  const link = last >= 0 ? TRAILING_URL_RE.exec(lines[last].trimEnd()) : null;
  if (link) {
    url ||= link[1];
    lines[last] = lines[last].trimEnd().slice(0, link.index);
  }

  // Spasi di awal baris pertama adalah posisi chord: hanya baris kosong yang dibuang.
  text = lines.join('\n').replace(/^(?:[^\S\n]*\n)+/, '').trimEnd();
  // Chrome membungkus teks yang diblok dengan kutip.
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1);

  const shared: SharedContent = { title, text };
  const sourceUrl = normalizeSourceUrl(url);
  if (sourceUrl) shared.url = sourceUrl;
  return shared;
}

/** `draftContent` = isi lagu di draft lagu baru (`''` kalau tidak ada). */
export function planShare(shared: SharedContent, draftContent: string): SharePlan {
  const cleaned = cleanPastedSong(shared.text);
  const kind = cleaned.ok ? 'song' : shared.url ? 'link' : 'empty';
  const hasDraft = draftContent.trim() !== '';
  if (!hasDraft) return { kind, draft: 'apply' };
  const same = draftContent === cleaned.content || draftContent === shared.text;
  return { kind, draft: kind === 'empty' || same ? 'keep' : 'ask' };
}

let pending: SharedContent | null = null;

export function setPendingShare(shared: SharedContent): void {
  pending = shared;
}

/** Sekali pakai: kiriman yang sudah diambil tidak muncul lagi. */
export function takePendingShare(): SharedContent | null {
  const shared = pending;
  pending = null;
  return shared;
}

/**
 * Dipanggil sekali saat boot, sebelum router. Query dihapus supaya refresh tidak memproses ulang,
 * lalu aplikasi diarahkan ke editor lagu baru.
 */
export function consumeShare(): void {
  const shared = parseShareParams(window.location.search);
  if (!shared) return;
  setPendingShare(shared);
  window.history.replaceState(null, '', `${window.location.pathname}#/song/new`);
}
