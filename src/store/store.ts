// Satu-satunya modul yang membaca/menulis localStorage. Semua akses dibungkus try/catch:
// kalau penyimpanan gagal, aplikasi tetap jalan dengan data di memori + peringatan.
// Lihat docs/02-ARSITEKTUR.md bagian "Data tersimpan (store)".
import { createId } from './id';
import { normalizeOffset, parseKey } from '../core/keys';
import type { KeyName } from '../core/keys';
import type { EasyLevel } from '../core/simplifier';
import {
  emptyData,
  isLocalDate,
  mergeData,
  mergeSettings,
  normalizeDraft,
  normalizeSourceUrl,
  normalizeStoredData,
} from './schema';
import type { EditorDraft, MergeSummary, NormalizeResult, Setlist, Settings, Song, StoredData } from './schema';

export const STORAGE_KEY = 'chord-transposer:v1';
export const DRAFT_KEY = 'chord-transposer:draft';
export const BACKUP_KEY_PREFIX = 'chord-transposer:backup:';

/** Bagian dari `Storage` yang dipakai (supaya bisa diganti tiruan di test). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoreOptions {
  storage: StorageLike | null;
  now?: () => number;
  newId?: () => string;
}

export interface SongInput {
  title: string;
  artist: string;
  originalKey: KeyName;
  /** Teks asli; disimpan persis apa adanya. */
  content: string;
  /** Tidak diisi = lagu tanpa link sumber. */
  sourceUrl?: string;
  /** Tidak diisi = kunci terakhir dipakai tidak diubah. */
  lastOffset?: number;
}

export type DraftInput = Omit<EditorDraft, 'savedAt'>;

/**
 * - `unavailable`: localStorage tidak ada/ditolak browser.
 * - `read-failed`: gagal membaca; tidak menulis apa pun supaya data lama tidak tertimpa.
 * - `write-failed`: gagal menyimpan (mis. kuota penuh); dicoba lagi di perubahan berikutnya.
 * - `corrupt`: data rusak; salinannya disimpan di key backup.
 * - `newer`: data dari versi aplikasi yang lebih baru; tidak ditimpa.
 */
export type StoreWarning = 'unavailable' | 'read-failed' | 'write-failed' | 'corrupt' | 'newer';

/** Isian nama & tanggal setlist. `date` kosong/tidak sah → tanpa tanggal. */
export interface SetlistInput {
  name: string;
  date?: string;
}

/** Hasil membaca file import sebelum dikonfirmasi pengguna. */
export type ImportPreview =
  | {
      ok: true;
      /** Data dari file (sudah divalidasi & dirapikan), untuk diteruskan ke `importData`. */
      data: StoredData;
      totals: { songs: number; setlists: number };
      /** Perkiraan hasil gabung dengan data perangkat saat ini. */
      summary: MergeSummary;
      /** Entri rusak di file yang dilewati. */
      dropped: number;
    }
  | { ok: false; reason: 'invalid' | 'newer' };

export interface StoreStatus {
  /** `false` = perubahan hanya ada di memori dan hilang saat halaman ditutup. */
  persistent: boolean;
  warning: StoreWarning | null;
}

export interface Store {
  status(): StoreStatus;
  /** Urut terakhir dibuka (terbaru di atas). `query` mencari judul/artis tanpa peduli huruf besar/kecil. */
  listSongs(query?: string): Song[];
  getSong(id: string): Song | null;
  createSong(input: SongInput): Song;
  updateSong(id: string, input: SongInput): Song | null;
  deleteSong(id: string): boolean;
  markOpened(id: string): void;
  setLastOffset(id: string, offset: number): void;
  setLastEasyLevel(id: string, level: EasyLevel): void;
  /** Setlist, terbaru diubah di atas. */
  listSetlists(): Setlist[];
  getSetlist(id: string): Setlist | null;
  createSetlist(input: SetlistInput): Setlist;
  updateSetlist(id: string, input: SetlistInput): Setlist | null;
  deleteSetlist(id: string): boolean;
  /** Tambah lagu di akhir setlist; kunci & level awal = pemakaian terakhir lagu itu. */
  addSetlistItem(setlistId: string, songId: string): boolean;
  removeSetlistItem(setlistId: string, index: number): boolean;
  /** Geser item satu posisi (−1 naik, +1 turun). */
  moveSetlistItem(setlistId: string, index: number, delta: -1 | 1): boolean;
  /** Kunci & level dalam setlist disimpan ke item, bukan ke lagu. Tidak mengubah `updatedAt`. */
  setSetlistItemOffset(setlistId: string, index: number, offset: number): void;
  setSetlistItemEasyLevel(setlistId: string, index: number, level: EasyLevel): void;
  /** Seluruh data untuk file export (lagu, setlist, pengaturan; tanpa draft). */
  exportData(): StoredData;
  /** Validasi isi file import & hitung ringkasannya. Tidak mengubah apa pun. */
  previewImport(raw: unknown): ImportPreview;
  /** Gabungkan data import per id (lihat `mergeData`); tidak pernah menghapus data yang ada. */
  importData(incoming: StoredData): MergeSummary;
  getSettings(): Settings;
  /** Ubah sebagian pengaturan; hasil akhir (sudah dijepit/divalidasi) dikembalikan. */
  updateSettings(patch: Partial<Settings>): Settings;
  getDraft(): EditorDraft | null;
  saveDraft(draft: DraftInput): void;
  clearDraft(): void;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function normalizedKey(name: KeyName): KeyName {
  const key = parseKey(name);
  if (!key) throw new Error(`Kunci tidak valid: ${name}`);
  return key.name;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function createStore(options: StoreOptions): Store {
  const storage = options.storage;
  const now = options.now ?? (() => Date.now());
  const newId = options.newId ?? (() => createId());

  let persistent = storage !== null;
  let warning: StoreWarning | null = storage ? null : 'unavailable';
  let data: StoredData = emptyData();
  let draft: EditorDraft | null = null;

  const backup = (raw: string): void => {
    warning = 'corrupt';
    try {
      storage?.setItem(`${BACKUP_KEY_PREFIX}${now()}`, raw);
    } catch {
      persistent = false; // tanpa backup, data asli tidak boleh ditimpa
    }
  };

  const load = (s: StorageLike): void => {
    let raw: string | null;
    let rawDraft: string | null;
    try {
      raw = s.getItem(STORAGE_KEY);
      rawDraft = s.getItem(DRAFT_KEY);
    } catch {
      persistent = false;
      warning = 'read-failed';
      return;
    }

    if (rawDraft !== null) draft = normalizeDraft(parseJson(rawDraft));
    if (raw === null) return;

    const parsed = parseJson(raw);
    const result: NormalizeResult =
      parsed === undefined ? { ok: false, reason: 'invalid' } : normalizeStoredData(parsed);
    if (result.ok) {
      data = result.data;
      if (result.dropped > 0) backup(raw);
    } else if (result.reason === 'newer') {
      persistent = false;
      warning = 'newer';
    } else {
      backup(raw);
    }
  };

  if (storage) load(storage);

  const persist = (): void => {
    if (!persistent || !storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (warning === 'write-failed') warning = null;
    } catch {
      warning = 'write-failed';
    }
  };

  const persistDraft = (): void => {
    if (!persistent || !storage) return;
    try {
      if (draft) storage.setItem(DRAFT_KEY, JSON.stringify(draft));
      else storage.removeItem(DRAFT_KEY);
    } catch {
      // Draft tidak kritis: tetap ada di memori.
    }
  };

  const findSong = (id: string): Song | undefined => data.songs.find((song) => song.id === id);

  const findSetlist = (id: string): Setlist | undefined => data.setlists.find((setlist) => setlist.id === id);

  const applySetlistInput = (setlist: Setlist, input: SetlistInput): void => {
    setlist.name = input.name.trim();
    if (isLocalDate(input.date)) setlist.date = input.date;
    else delete setlist.date;
  };

  /** Ubah isi setlist (nama, tanggal, daftar item) → updatedAt diperbarui & disimpan. */
  const touchSetlist = (setlist: Setlist): void => {
    setlist.updatedAt = now();
    persist();
  };

  const applyInput = (song: Song, input: SongInput): void => {
    song.title = input.title.trim();
    song.originalKey = normalizedKey(input.originalKey);
    song.content = input.content;
    const artist = input.artist.trim();
    if (artist) song.artist = artist;
    else delete song.artist;
    const sourceUrl = normalizeSourceUrl(input.sourceUrl);
    if (sourceUrl) song.sourceUrl = sourceUrl;
    else delete song.sourceUrl;
    if (input.lastOffset !== undefined) song.lastOffset = normalizeOffset(input.lastOffset);
  };

  return {
    status: () => ({ persistent, warning }),

    listSongs(query = '') {
      const q = query.trim().toLowerCase();
      const matches = q
        ? data.songs.filter(
            (song) => song.title.toLowerCase().includes(q) || (song.artist ?? '').toLowerCase().includes(q),
          )
        : data.songs;
      return clone(
        [...matches].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt || a.title.localeCompare(b.title, 'id')),
      );
    },

    getSong(id) {
      const song = findSong(id);
      return song ? clone(song) : null;
    },

    createSong(input) {
      const time = now();
      const song: Song = {
        id: newId(),
        title: '',
        originalKey: 'C',
        content: '',
        lastOffset: 0,
        lastEasyLevel: data.settings.defaultEasyLevel,
        createdAt: time,
        updatedAt: time,
        lastOpenedAt: time,
      };
      applyInput(song, input);
      data.songs.push(song);
      persist();
      return clone(song);
    },

    updateSong(id, input) {
      const song = findSong(id);
      if (!song) return null;
      applyInput(song, input);
      song.updatedAt = now();
      persist();
      return clone(song);
    },

    deleteSong(id) {
      const before = data.songs.length;
      data.songs = data.songs.filter((song) => song.id !== id);
      if (data.songs.length === before) return false;
      for (const setlist of data.setlists) {
        setlist.items = setlist.items.filter((item) => item.songId !== id);
      }
      persist();
      if (draft?.songId === id) {
        draft = null;
        persistDraft();
      }
      return true;
    },

    markOpened(id) {
      const song = findSong(id);
      if (!song) return;
      song.lastOpenedAt = now();
      persist();
    },

    setLastOffset(id, offset) {
      const song = findSong(id);
      if (!song) return;
      const next = normalizeOffset(offset);
      if (song.lastOffset === next) return;
      song.lastOffset = next;
      persist();
    },

    setLastEasyLevel(id, level) {
      const song = findSong(id);
      if (!song || song.lastEasyLevel === level) return;
      song.lastEasyLevel = level;
      persist();
    },

    listSetlists() {
      return clone([...data.setlists].sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name, 'id')));
    },

    getSetlist(id) {
      const setlist = findSetlist(id);
      return setlist ? clone(setlist) : null;
    },

    createSetlist(input) {
      const time = now();
      const setlist: Setlist = { id: newId(), name: '', items: [], createdAt: time, updatedAt: time };
      applySetlistInput(setlist, input);
      data.setlists.push(setlist);
      persist();
      return clone(setlist);
    },

    updateSetlist(id, input) {
      const setlist = findSetlist(id);
      if (!setlist) return null;
      applySetlistInput(setlist, input);
      touchSetlist(setlist);
      return clone(setlist);
    },

    deleteSetlist(id) {
      const before = data.setlists.length;
      data.setlists = data.setlists.filter((setlist) => setlist.id !== id);
      if (data.setlists.length === before) return false;
      persist();
      return true;
    },

    addSetlistItem(setlistId, songId) {
      const setlist = findSetlist(setlistId);
      const song = findSong(songId);
      if (!setlist || !song) return false;
      setlist.items.push({ songId, offset: song.lastOffset, easyLevel: song.lastEasyLevel });
      touchSetlist(setlist);
      return true;
    },

    removeSetlistItem(setlistId, index) {
      const setlist = findSetlist(setlistId);
      if (!setlist || !setlist.items[index]) return false;
      setlist.items.splice(index, 1);
      touchSetlist(setlist);
      return true;
    },

    moveSetlistItem(setlistId, index, delta) {
      const setlist = findSetlist(setlistId);
      const target = index + delta;
      if (!setlist || !setlist.items[index] || !setlist.items[target]) return false;
      [setlist.items[index], setlist.items[target]] = [setlist.items[target], setlist.items[index]];
      touchSetlist(setlist);
      return true;
    },

    setSetlistItemOffset(setlistId, index, offset) {
      const item = findSetlist(setlistId)?.items[index];
      const next = normalizeOffset(offset);
      if (!item || item.offset === next) return;
      item.offset = next;
      persist();
    },

    setSetlistItemEasyLevel(setlistId, index, level) {
      const item = findSetlist(setlistId)?.items[index];
      if (!item || item.easyLevel === level) return;
      item.easyLevel = level;
      persist();
    },

    exportData: () => clone(data),

    previewImport(raw) {
      const result = normalizeStoredData(raw);
      if (!result.ok) return result;
      return {
        ok: true,
        data: result.data,
        totals: { songs: result.data.songs.length, setlists: result.data.setlists.length },
        summary: mergeData(data, result.data).summary,
        dropped: result.dropped,
      };
    },

    importData(incoming) {
      const merged = mergeData(data, incoming);
      data = merged.data;
      persist();
      return merged.summary;
    },

    getSettings: () => clone(data.settings),

    updateSettings(patch) {
      const next = mergeSettings(data.settings, patch);
      const changed = (Object.keys(next) as (keyof Settings)[]).some((key) => next[key] !== data.settings[key]);
      if (changed) {
        data.settings = next;
        persist();
      }
      return clone(next);
    },

    getDraft: () => (draft ? clone(draft) : null),

    saveDraft(input) {
      draft = { ...input, savedAt: now() };
      persistDraft();
    },

    clearDraft() {
      draft = null;
      persistDraft();
    },
  };
}

function browserStorage(): StorageLike | null {
  // Membaca `window.localStorage` saja bisa melempar error (mis. cookie diblokir).
  // Gagal tulis (kuota penuh, mode privat) ditangani per operasi lewat peringatan `write-failed`.
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

let appStore: Store | null = null;

/** Store aplikasi (memakai localStorage browser). Dibuat sekali saat pertama dipakai. */
export function getStore(): Store {
  appStore ??= createStore({ storage: browserStorage() });
  return appStore;
}
