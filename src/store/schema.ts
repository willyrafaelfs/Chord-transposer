// Tipe data tersimpan + versi + validasi/migrasi. Tidak menyentuh localStorage (itu tugas store.ts).
// Lihat docs/02-ARSITEKTUR.md bagian "Data tersimpan (store)".
import { normalizeOffset, parseKey } from '../core/keys';
import type { KeyName } from '../core/keys';
import { EASY_LEVELS } from '../core/simplifier';
import type { EasyLevel } from '../core/simplifier';

export const SCHEMA_VERSION = 1;

export interface Song {
  id: string;
  title: string;
  artist?: string;
  originalKey: KeyName;
  /** TEKS ASLI, tidak pernah diubah oleh transpose. */
  content: string;
  /** Kunci terakhir dipakai, −5..+6. */
  lastOffset: number;
  lastEasyLevel: EasyLevel;
  createdAt: number;
  /** Terakhir isi lagu diubah (bukan saat ganti kunci). */
  updatedAt: number;
  /** Terakhir dibuka; urutan perpustakaan. */
  lastOpenedAt: number;
  /** Link sumber: hanya `https://`, ≤ 2048 karakter. */
  sourceUrl?: string;
}

export interface SetlistItem {
  songId: string;
  offset: number;
  easyLevel: EasyLevel;
}

export interface Setlist {
  id: string;
  name: string;
  date?: string;
  items: SetlistItem[];
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  fontSize: number;
  fitToScreen: boolean;
  showOriginalChord: boolean;
  defaultEasyLevel: EasyLevel;
  scrollSpeed: number;
  theme: 'dark' | 'light';
}

export interface StoredData {
  version: 1;
  songs: Song[];
  setlists: Setlist[];
  settings: Settings;
}

/** Isi editor yang belum disimpan (key terpisah, tidak ikut export). */
export interface EditorDraft {
  /** `null` = lagu baru. */
  songId: string | null;
  title: string;
  artist: string;
  originalKey: KeyName;
  content: string;
  savedAt: number;
  sourceUrl?: string;
  /** Offset yang dipasang saat disimpan (tombol "Samakan nadanya"). */
  lastOffset?: number;
  /** Capo yang ditulis sumber, supaya pemberitahuannya tidak hilang. */
  capo?: number;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  fontSize: 18,
  fitToScreen: true,
  showOriginalChord: true,
  defaultEasyLevel: 'simple',
  scrollSpeed: 20,
  theme: 'dark',
};

export const FONT_SIZE_RANGE = { min: 12, max: 32 } as const;
export const SCROLL_SPEED_RANGE = { min: 5, max: 80 } as const;

export function emptyData(): StoredData {
  return { version: 1, songs: [], setlists: [], settings: { ...DEFAULT_SETTINGS } };
}

export type NormalizeResult =
  | { ok: true; data: StoredData; dropped: number }
  | { ok: false; reason: 'invalid' | 'newer' };

// ---------- helper validasi ----------

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function numInRange(value: unknown, range: { min: number; max: number }, fallback: number): number {
  const n = num(value, fallback);
  return n >= range.min && n <= range.max ? n : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function easyLevel(value: unknown, fallback: EasyLevel): EasyLevel {
  return EASY_LEVELS.find((level) => level === value) ?? fallback;
}

function keyName(value: unknown): KeyName {
  return (typeof value === 'string' ? parseKey(value)?.name : undefined) ?? 'C';
}

const MAX_SOURCE_URL = 2048;

/** Link sumber yang boleh disimpan, tanpa fragmen sorotan Chrome. `undefined` kalau tidak sah. */
export function normalizeSourceUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const url = value.replace(/#:~:.*$/, '');
  return url.startsWith('https://') && url.length <= MAX_SOURCE_URL ? url : undefined;
}

// ---------- normalisasi per jenis ----------

function normalizeSong(raw: unknown): Song | null {
  if (!isObject(raw) || typeof raw.id !== 'string' || raw.id === '' || typeof raw.content !== 'string') {
    return null;
  }
  const createdAt = num(raw.createdAt, 0);
  const updatedAt = num(raw.updatedAt, createdAt);
  const song: Song = {
    id: raw.id,
    title: str(raw.title, ''),
    originalKey: keyName(raw.originalKey),
    content: raw.content,
    lastOffset: normalizeOffset(Math.trunc(num(raw.lastOffset, 0))),
    lastEasyLevel: easyLevel(raw.lastEasyLevel, DEFAULT_SETTINGS.defaultEasyLevel),
    createdAt,
    updatedAt,
    lastOpenedAt: num(raw.lastOpenedAt, updatedAt),
  };
  if (typeof raw.artist === 'string' && raw.artist !== '') song.artist = raw.artist;
  const sourceUrl = normalizeSourceUrl(raw.sourceUrl);
  if (sourceUrl) song.sourceUrl = sourceUrl;
  return song;
}

function normalizeSetlistItem(raw: unknown): SetlistItem | null {
  if (!isObject(raw) || typeof raw.songId !== 'string') return null;
  return {
    songId: raw.songId,
    offset: normalizeOffset(Math.trunc(num(raw.offset, 0))),
    easyLevel: easyLevel(raw.easyLevel, DEFAULT_SETTINGS.defaultEasyLevel),
  };
}

function normalizeSetlist(raw: unknown, onDrop: () => void): Setlist | null {
  if (!isObject(raw) || typeof raw.id !== 'string' || raw.id === '') return null;
  const items: SetlistItem[] = [];
  for (const rawItem of Array.isArray(raw.items) ? raw.items : []) {
    const item = normalizeSetlistItem(rawItem);
    if (item) items.push(item);
    else onDrop();
  }
  const createdAt = num(raw.createdAt, 0);
  const setlist: Setlist = {
    id: raw.id,
    name: str(raw.name, ''),
    items,
    createdAt,
    updatedAt: num(raw.updatedAt, createdAt),
  };
  if (isLocalDate(raw.date)) setlist.date = raw.date;
  return setlist;
}

function normalizeSettings(raw: unknown): Settings {
  const s = isObject(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  return {
    fontSize: numInRange(s.fontSize, FONT_SIZE_RANGE, d.fontSize),
    fitToScreen: bool(s.fitToScreen, d.fitToScreen),
    showOriginalChord: bool(s.showOriginalChord, d.showOriginalChord),
    defaultEasyLevel: easyLevel(s.defaultEasyLevel, d.defaultEasyLevel),
    scrollSpeed: numInRange(s.scrollSpeed, SCROLL_SPEED_RANGE, d.scrollSpeed),
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : d.theme,
  };
}

/** Tanggal lokal "YYYY-MM-DD" yang benar-benar ada di kalender. */
export function isLocalDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function clampToRange(value: unknown, range: { min: number; max: number }, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(range.max, Math.max(range.min, Math.round(value)));
}

/**
 * Gabungkan perubahan pengaturan dari UI. Angka dijepit ke rentangnya; nilai yang tidak sah
 * diabaikan (nilai lama dipertahankan). Objek asal tidak diubah.
 */
export function mergeSettings(current: Settings, patch: Partial<Settings>): Settings {
  const p: Obj = { ...patch };
  return {
    fontSize: clampToRange(p.fontSize, FONT_SIZE_RANGE, current.fontSize),
    fitToScreen: bool(p.fitToScreen, current.fitToScreen),
    showOriginalChord: bool(p.showOriginalChord, current.showOriginalChord),
    defaultEasyLevel: easyLevel(p.defaultEasyLevel, current.defaultEasyLevel),
    scrollSpeed: clampToRange(p.scrollSpeed, SCROLL_SPEED_RANGE, current.scrollSpeed),
    theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : current.theme,
  };
}

function normalizeV1(raw: Obj): { data: StoredData; dropped: number } {
  let dropped = 0;
  const onDrop = (): void => {
    dropped++;
  };

  const songs: Song[] = [];
  for (const rawSong of Array.isArray(raw.songs) ? raw.songs : []) {
    const song = normalizeSong(rawSong);
    if (song) songs.push(song);
    else onDrop();
  }

  const setlists: Setlist[] = [];
  for (const rawSetlist of Array.isArray(raw.setlists) ? raw.setlists : []) {
    const setlist = normalizeSetlist(rawSetlist, onDrop);
    if (setlist) setlists.push(setlist);
    else onDrop();
  }

  return { data: { version: 1, songs, setlists, settings: normalizeSettings(raw.settings) }, dropped };
}

/**
 * Validasi + migrasi data yang dibaca dari penyimpanan/import.
 * `dropped` = jumlah entri rusak yang dibuang (pemanggil wajib membuat backup kalau > 0).
 * Kalau versi naik nanti: tambahkan migrasi vN → vN+1 di sini, jangan buang data lama.
 */
export function normalizeStoredData(raw: unknown): NormalizeResult {
  if (!isObject(raw) || typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 1) {
    return { ok: false, reason: 'invalid' };
  }
  if (raw.version > SCHEMA_VERSION) return { ok: false, reason: 'newer' };
  return { ok: true, ...normalizeV1(raw) };
}

export function normalizeDraft(raw: unknown): EditorDraft | null {
  if (!isObject(raw)) return null;
  const { songId, title, artist, originalKey, content, savedAt } = raw;
  if (songId !== null && typeof songId !== 'string') return null;
  if (typeof title !== 'string' || typeof artist !== 'string' || typeof content !== 'string') return null;
  if (typeof originalKey !== 'string') return null;
  const draft: EditorDraft = {
    songId, title, artist, originalKey: keyName(originalKey), content, savedAt: num(savedAt, 0),
  };
  const sourceUrl = normalizeSourceUrl(raw.sourceUrl);
  if (sourceUrl) draft.sourceUrl = sourceUrl;
  if (typeof raw.lastOffset === 'number' && Number.isFinite(raw.lastOffset)) {
    draft.lastOffset = normalizeOffset(Math.trunc(raw.lastOffset));
  }
  if (typeof raw.capo === 'number' && Number.isInteger(raw.capo) && raw.capo > 0) draft.capo = raw.capo;
  return draft;
}

// ---------- import: gabung per id ----------

export interface MergeCounts {
  /** Id belum ada → ditambahkan. */
  added: number;
  /** Id sudah ada dan versi file lebih baru diedit → diganti versi file. */
  updated: number;
  /** Id sudah ada dan versi di perangkat sama/lebih baru → dipertahankan. */
  kept: number;
}

export interface MergeSummary {
  songs: MergeCounts;
  setlists: MergeCounts;
  /** Item setlist yang lagunya tidak ada (dibuang). */
  droppedItems: number;
}

function mergeById<T extends { id: string; updatedAt: number }>(current: readonly T[], incoming: readonly T[]): {
  items: T[];
  counts: MergeCounts;
} {
  const items = current.map((item) => structuredClone(item));
  const index = new Map(items.map((item, i) => [item.id, i]));
  const counts: MergeCounts = { added: 0, updated: 0, kept: 0 };
  for (const item of incoming) {
    const at = index.get(item.id);
    if (at === undefined) {
      index.set(item.id, items.length);
      items.push(structuredClone(item));
      counts.added++;
    } else if (item.updatedAt > items[at].updatedAt) {
      items[at] = structuredClone(item);
      counts.updated++;
    } else {
      counts.kept++;
    }
  }
  return { items, counts };
}

/**
 * Gabungkan data hasil import ke data perangkat berdasarkan `id`. Tidak pernah menghapus data
 * yang sudah ada: id yang sama diganti versi file hanya kalau versi file lebih baru diedit
 * (`updatedAt`). Pengaturan perangkat dipertahankan. Input tidak diubah.
 */
export function mergeData(current: StoredData, incoming: StoredData): { data: StoredData; summary: MergeSummary } {
  const songs = mergeById(current.songs, incoming.songs);
  const setlists = mergeById(current.setlists, incoming.setlists);
  const songIds = new Set(songs.items.map((song) => song.id));
  let droppedItems = 0;
  for (const setlist of setlists.items) {
    const kept = setlist.items.filter((item) => songIds.has(item.songId));
    droppedItems += setlist.items.length - kept.length;
    setlist.items = kept;
  }
  return {
    data: { version: SCHEMA_VERSION, songs: songs.items, setlists: setlists.items, settings: { ...current.settings } },
    summary: { songs: songs.counts, setlists: setlists.counts, droppedItems },
  };
}
