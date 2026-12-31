import { beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_KEY_PREFIX, DRAFT_KEY, STORAGE_KEY, createStore } from '../src/store/store';
import type { SongInput, StorageLike, Store } from '../src/store/store';

/** localStorage tiruan. `failRead`/`failWrite` mensimulasikan error browser (mode privat, kuota penuh). */
class FakeStorage implements StorageLike {
  readonly map = new Map<string, string>();
  failRead = false;
  failWrite = false;
  writes = 0;

  getItem(key: string): string | null {
    if (this.failRead) throw new Error('SecurityError');
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrite) throw new Error('QuotaExceededError');
    this.writes++;
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    if (this.failWrite) throw new Error('QuotaExceededError');
    this.map.delete(key);
  }
}

const input: SongInput = { title: 'Lagu Satu', artist: 'Penyanyi', originalKey: 'C', content: 'C  G\nTuhan baik' };

let storage: FakeStorage;
let clock: number;
let ids: number;

function makeStore(s: StorageLike | null = storage): Store {
  return createStore({ storage: s, now: () => clock, newId: () => `id-${++ids}` });
}

function stored(): unknown {
  return JSON.parse(storage.map.get(STORAGE_KEY) ?? 'null');
}

beforeEach(() => {
  storage = new FakeStorage();
  clock = 1000;
  ids = 0;
});

describe('memuat', () => {
  it('penyimpanan kosong → data kosong, persisten, tanpa peringatan', () => {
    const store = makeStore();
    expect(store.listSongs()).toEqual([]);
    expect(store.status()).toEqual({ persistent: true, warning: null });
  });

  it('data tersimpan terbaca lagi oleh store baru', () => {
    makeStore().createSong(input);
    const again = makeStore();
    expect(again.listSongs().map((s) => s.title)).toEqual(['Lagu Satu']);
  });
});

describe('CRUD lagu', () => {
  it('createSong menyimpan teks asli + default, dengan versi skema', () => {
    const song = makeStore().createSong({ ...input, title: '  Lagu Satu  ' });
    expect(song).toEqual({
      id: 'id-1',
      title: 'Lagu Satu',
      artist: 'Penyanyi',
      originalKey: 'C',
      content: 'C  G\nTuhan baik',
      lastOffset: 0,
      lastEasyLevel: 'simple',
      createdAt: 1000,
      updatedAt: 1000,
      lastOpenedAt: 1000,
    });
    expect(stored()).toMatchObject({ version: 1, songs: [song] });
  });

  it('teks lagu disimpan persis (spasi di awal/akhir & baris kosong tidak diubah)', () => {
    const content = '  C      G/B  \n\nTuhan baik  \n';
    const store = makeStore();
    const song = store.createSong({ ...input, content });
    expect(makeStore().getSong(song.id)?.content).toBe(content);
  });

  it('kunci asli dinormalkan; kunci tidak valid ditolak', () => {
    const store = makeStore();
    expect(store.createSong({ ...input, originalKey: 'C#' }).originalKey).toBe('Db');
    expect(() => store.createSong({ ...input, originalKey: 'H' })).toThrow();
  });

  it('artis kosong tidak disimpan', () => {
    expect(makeStore().createSong({ ...input, artist: '   ' })).not.toHaveProperty('artist');
  });

  it('updateSong mengubah isi & updatedAt, mempertahankan id, createdAt, lastOffset', () => {
    const store = makeStore();
    const song = store.createSong(input);
    store.setLastOffset(song.id, 2);
    clock = 2000;
    const updated = store.updateSong(song.id, { ...input, title: 'Baru', content: 'Am' });
    expect(updated).toMatchObject({ id: song.id, title: 'Baru', content: 'Am', createdAt: 1000, updatedAt: 2000 });
    expect(updated?.lastOffset).toBe(2);
    expect(makeStore().getSong(song.id)?.title).toBe('Baru');
  });

  it('updateSong untuk id yang tidak ada → null', () => {
    expect(makeStore().updateSong('tidak-ada', input)).toBeNull();
  });

  it('deleteSong menghapus lagu', () => {
    const store = makeStore();
    const song = store.createSong(input);
    expect(store.deleteSong(song.id)).toBe(true);
    expect(store.getSong(song.id)).toBeNull();
    expect(makeStore().listSongs()).toEqual([]);
    expect(store.deleteSong(song.id)).toBe(false);
  });

  it('objek yang dikembalikan adalah salinan (tidak bisa mengubah isi store)', () => {
    const store = makeStore();
    const song = store.createSong(input);
    song.title = 'diubah dari luar';
    const listed = store.listSongs();
    listed[0].content = 'diubah';
    expect(store.getSong(song.id)).toMatchObject({ title: 'Lagu Satu', content: input.content });
  });
});

describe('urutan & pencarian', () => {
  function seed(store: Store): void {
    store.createSong({ ...input, title: 'Bapa Engkau Sungguh Baik', artist: 'Lama' });
    clock = 2000;
    store.createSong({ ...input, title: 'Kasih Setia', artist: 'Penyanyi Kedua' });
    clock = 3000;
    store.createSong({ ...input, title: 'Hari Ini', artist: '' });
  }

  it('urut terakhir dibuka di atas', () => {
    const store = makeStore();
    seed(store);
    expect(store.listSongs().map((s) => s.title)).toEqual(['Hari Ini', 'Kasih Setia', 'Bapa Engkau Sungguh Baik']);
    clock = 4000;
    store.markOpened('id-1');
    expect(store.listSongs()[0].title).toBe('Bapa Engkau Sungguh Baik');
    expect(makeStore().listSongs()[0].title).toBe('Bapa Engkau Sungguh Baik');
  });

  it('markOpened tidak mengubah updatedAt', () => {
    const store = makeStore();
    seed(store);
    clock = 9000;
    store.markOpened('id-1');
    expect(store.getSong('id-1')).toMatchObject({ updatedAt: 1000, lastOpenedAt: 9000 });
  });

  it('cari judul atau artis, tanpa memperhatikan huruf besar/kecil', () => {
    const store = makeStore();
    seed(store);
    expect(store.listSongs('BAIK').map((s) => s.title)).toEqual(['Bapa Engkau Sungguh Baik']);
    expect(store.listSongs('  penyanyi ').map((s) => s.title)).toEqual(['Kasih Setia']);
    expect(store.listSongs('xyz')).toEqual([]);
    expect(store.listSongs('')).toHaveLength(3);
  });
});

describe('lastOffset', () => {
  it('disimpan per lagu, dinormalkan ke −5..+6, tidak mengubah updatedAt', () => {
    const store = makeStore();
    const song = store.createSong(input);
    clock = 5000;
    store.setLastOffset(song.id, 11);
    expect(store.getSong(song.id)).toMatchObject({ lastOffset: -1, updatedAt: 1000 });
    expect(makeStore().getSong(song.id)?.lastOffset).toBe(-1);
  });

  it('isi lagu tidak berubah saat ganti kunci', () => {
    const store = makeStore();
    const song = store.createSong(input);
    store.setLastOffset(song.id, 2);
    expect(makeStore().getSong(song.id)?.content).toBe(input.content);
  });
});

describe('pengaturan', () => {
  it('updateSettings menyimpan & menjepit nilai, getSettings mengembalikan salinan', () => {
    const store = makeStore();
    expect(store.updateSettings({ fontSize: 50, theme: 'light' })).toMatchObject({ fontSize: 32, theme: 'light' });
    const copy = store.getSettings();
    copy.fontSize = 12;
    expect(store.getSettings().fontSize).toBe(32);
    expect(makeStore().getSettings()).toMatchObject({ fontSize: 32, theme: 'light' });
  });

  it('defaultEasyLevel dipakai untuk lagu baru', () => {
    const store = makeStore();
    store.updateSettings({ defaultEasyLevel: 'easiest' });
    expect(store.createSong(input).lastEasyLevel).toBe('easiest');
  });

  it('tanpa perubahan → tidak menulis', () => {
    const store = makeStore();
    const before = storage.writes;
    store.updateSettings({ fontSize: store.getSettings().fontSize });
    expect(storage.writes).toBe(before);
  });
});

describe('lastEasyLevel', () => {
  it('disimpan per lagu, tidak mengubah updatedAt maupun isi', () => {
    const store = makeStore();
    const song = store.createSong(input);
    expect(song.lastEasyLevel).toBe('simple');
    clock = 5000;
    store.setLastEasyLevel(song.id, 'easiest');
    expect(store.getSong(song.id)).toMatchObject({ lastEasyLevel: 'easiest', updatedAt: 1000, content: input.content });
    expect(makeStore().getSong(song.id)?.lastEasyLevel).toBe('easiest');
  });

  it('id yang tidak ada diabaikan', () => {
    const store = makeStore();
    store.setLastEasyLevel('tidak-ada', 'original');
    expect(storage.writes).toBe(0);
  });
});

describe('draft editor', () => {
  it('disimpan di key terpisah dan terbaca lagi', () => {
    const store = makeStore();
    store.saveDraft({ songId: null, title: 'T', artist: '', originalKey: 'G', content: 'G  D' });
    expect(storage.map.has(DRAFT_KEY)).toBe(true);
    expect(storage.map.has(STORAGE_KEY)).toBe(false);
    expect(makeStore().getDraft()).toEqual({
      songId: null,
      title: 'T',
      artist: '',
      originalKey: 'G',
      content: 'G  D',
      savedAt: 1000,
    });
  });

  it('clearDraft menghapus draft', () => {
    const store = makeStore();
    store.saveDraft({ songId: null, title: 'T', artist: '', originalKey: 'G', content: 'G' });
    store.clearDraft();
    expect(store.getDraft()).toBeNull();
    expect(makeStore().getDraft()).toBeNull();
  });

  it('draft rusak diabaikan', () => {
    storage.map.set(DRAFT_KEY, '{rusak');
    expect(makeStore().getDraft()).toBeNull();
  });

  it('menghapus lagu juga membuang draft lagu itu', () => {
    const store = makeStore();
    const song = store.createSong(input);
    store.saveDraft({ songId: song.id, title: 'T', artist: '', originalKey: 'C', content: 'C' });
    store.deleteSong(song.id);
    expect(store.getDraft()).toBeNull();
  });
});

describe('kegagalan penyimpanan (aplikasi tetap jalan di memori)', () => {
  it('localStorage tidak tersedia → di memori + peringatan', () => {
    const store = makeStore(null);
    const song = store.createSong(input);
    expect(store.getSong(song.id)?.title).toBe('Lagu Satu');
    expect(store.status()).toEqual({ persistent: false, warning: 'unavailable' });
  });

  it('gagal membaca → di memori, tidak pernah menulis (supaya data lama tidak tertimpa)', () => {
    storage.map.set(STORAGE_KEY, JSON.stringify({ version: 1, songs: [] }));
    storage.failRead = true;
    const store = makeStore();
    store.createSong(input);
    expect(store.status()).toEqual({ persistent: false, warning: 'read-failed' });
    expect(storage.writes).toBe(0);
  });

  it('gagal menulis (kuota penuh) → data tetap di memori + peringatan; pulih kalau berhasil lagi', () => {
    const store = makeStore();
    storage.failWrite = true;
    const song = store.createSong(input);
    expect(store.getSong(song.id)).not.toBeNull();
    expect(store.status()).toEqual({ persistent: true, warning: 'write-failed' });

    storage.failWrite = false;
    store.markOpened(song.id);
    expect(store.status()).toEqual({ persistent: true, warning: null });
    expect(makeStore().getSong(song.id)).not.toBeNull();
  });
});

describe('data lama tidak pernah dibuang', () => {
  it('JSON rusak → disalin ke key backup, lalu mulai kosong + peringatan', () => {
    storage.map.set(STORAGE_KEY, '{ini bukan json');
    const store = makeStore();
    expect(store.listSongs()).toEqual([]);
    expect(store.status()).toEqual({ persistent: true, warning: 'corrupt' });
    expect(storage.map.get(`${BACKUP_KEY_PREFIX}1000`)).toBe('{ini bukan json');
  });

  it('sebagian entri rusak → backup data mentah, entri valid tetap dipakai', () => {
    const raw = JSON.stringify({ version: 1, songs: [{ id: 'a', content: 'C', title: 'Valid' }, { title: 'rusak' }] });
    storage.map.set(STORAGE_KEY, raw);
    const store = makeStore();
    expect(store.listSongs().map((s) => s.title)).toEqual(['Valid']);
    expect(store.status().warning).toBe('corrupt');
    expect(storage.map.get(`${BACKUP_KEY_PREFIX}1000`)).toBe(raw);
  });

  it('backup gagal ditulis → jalan di memori saja, data asli tidak ditimpa', () => {
    storage.map.set(STORAGE_KEY, '{rusak');
    storage.failWrite = true;
    const store = makeStore();
    storage.failWrite = false;
    store.createSong(input);
    expect(store.status()).toEqual({ persistent: false, warning: 'corrupt' });
    expect(storage.map.get(STORAGE_KEY)).toBe('{rusak');
  });

  it('data dari versi yang lebih baru tidak pernah ditimpa', () => {
    const raw = JSON.stringify({ version: 2, songs: [] });
    storage.map.set(STORAGE_KEY, raw);
    const store = makeStore();
    store.createSong(input);
    expect(store.status()).toEqual({ persistent: false, warning: 'newer' });
    expect(storage.map.get(STORAGE_KEY)).toBe(raw);
  });
});

describe('pengaturan', () => {
  it('default kalau belum ada', () => {
    expect(makeStore().getSettings().defaultEasyLevel).toBe('simple');
  });
});

describe('setlist', () => {
  function setup() {
    const store = makeStore();
    const a = store.createSong({ ...input, title: 'A' });
    const b = store.createSong({ ...input, title: 'B', originalKey: 'G' });
    const c = store.createSong({ ...input, title: 'C' });
    return { store, a, b, c };
  }
  const titles = (store: Store, id: string): string[] =>
    (store.getSetlist(id)?.items ?? []).map((item) => store.getSong(item.songId)?.title ?? '?');

  it('createSetlist: nama dirapikan, tanggal YYYY-MM-DD opsional, tersimpan', () => {
    const store = makeStore();
    const s = store.createSetlist({ name: '  Ibadah Minggu  ', date: '2026-12-20' });
    expect(s).toEqual({ id: 'id-1', name: 'Ibadah Minggu', date: '2026-12-20', items: [], createdAt: 1000, updatedAt: 1000 });
    expect(makeStore().getSetlist(s.id)).toEqual(s);
    expect(store.createSetlist({ name: 'X', date: '20-12-2026' })).not.toHaveProperty('date');
    expect(store.createSetlist({ name: 'X', date: '2026-02-30' })).not.toHaveProperty('date');
    expect(store.createSetlist({ name: 'X' })).not.toHaveProperty('date');
  });

  it('listSetlists: terbaru diubah di atas', () => {
    const store = makeStore();
    const s1 = store.createSetlist({ name: 'Satu' });
    clock = 2000;
    store.createSetlist({ name: 'Dua' });
    clock = 3000;
    store.updateSetlist(s1.id, { name: 'Satu (baru)' });
    expect(store.listSetlists().map((s) => s.name)).toEqual(['Satu (baru)', 'Dua']);
  });

  it('updateSetlist: ganti nama & tanggal, hapus tanggal', () => {
    const store = makeStore();
    const s = store.createSetlist({ name: 'Satu', date: '2026-12-20' });
    clock = 2000;
    expect(store.updateSetlist(s.id, { name: 'Dua', date: '' })).toMatchObject({ name: 'Dua', updatedAt: 2000 });
    expect(store.getSetlist(s.id)).not.toHaveProperty('date');
    expect(store.updateSetlist('tidak-ada', { name: 'x' })).toBeNull();
  });

  it('deleteSetlist', () => {
    const store = makeStore();
    const s = store.createSetlist({ name: 'Satu' });
    expect(store.deleteSetlist(s.id)).toBe(true);
    expect(store.getSetlist(s.id)).toBeNull();
    expect(store.deleteSetlist(s.id)).toBe(false);
  });

  it('addSetlistItem: kunci & level awal dari pemakaian terakhir lagu; lagu sama boleh dua kali', () => {
    const { store, a, b } = setup();
    store.setLastOffset(b.id, 2);
    store.setLastEasyLevel(b.id, 'easiest');
    const s = store.createSetlist({ name: 'S' });
    clock = 2000;
    expect(store.addSetlistItem(s.id, a.id)).toBe(true);
    expect(store.addSetlistItem(s.id, b.id)).toBe(true);
    expect(store.addSetlistItem(s.id, a.id)).toBe(true);
    expect(store.getSetlist(s.id)).toMatchObject({
      updatedAt: 2000,
      items: [
        { songId: a.id, offset: 0, easyLevel: 'simple' },
        { songId: b.id, offset: 2, easyLevel: 'easiest' },
        { songId: a.id, offset: 0, easyLevel: 'simple' },
      ],
    });
  });

  it('addSetlistItem: lagu atau setlist tidak ada → false', () => {
    const { store, a } = setup();
    const s = store.createSetlist({ name: 'S' });
    expect(store.addSetlistItem(s.id, 'tidak-ada')).toBe(false);
    expect(store.addSetlistItem('tidak-ada', a.id)).toBe(false);
    expect(store.getSetlist(s.id)?.items).toEqual([]);
  });

  it('moveSetlistItem: naik/turun, batas diabaikan', () => {
    const { store, a, b, c } = setup();
    const s = store.createSetlist({ name: 'S' });
    for (const song of [a, b, c]) store.addSetlistItem(s.id, song.id);
    expect(store.moveSetlistItem(s.id, 2, -1)).toBe(true);
    expect(titles(store, s.id)).toEqual(['A', 'C', 'B']);
    expect(store.moveSetlistItem(s.id, 0, 1)).toBe(true);
    expect(titles(store, s.id)).toEqual(['C', 'A', 'B']);
    expect(store.moveSetlistItem(s.id, 0, -1)).toBe(false);
    expect(store.moveSetlistItem(s.id, 2, 1)).toBe(false);
    expect(store.moveSetlistItem(s.id, 7, -1)).toBe(false);
    expect(titles(store, s.id)).toEqual(['C', 'A', 'B']);
  });

  it('removeSetlistItem', () => {
    const { store, a, b } = setup();
    const s = store.createSetlist({ name: 'S' });
    store.addSetlistItem(s.id, a.id);
    store.addSetlistItem(s.id, b.id);
    expect(store.removeSetlistItem(s.id, 0)).toBe(true);
    expect(titles(store, s.id)).toEqual(['B']);
    expect(store.removeSetlistItem(s.id, 5)).toBe(false);
  });

  it('kunci & level item disimpan ke item, bukan ke lagu', () => {
    const { store, a } = setup();
    const s = store.createSetlist({ name: 'S' });
    store.addSetlistItem(s.id, a.id);
    store.addSetlistItem(s.id, a.id);
    clock = 5000;
    store.setSetlistItemOffset(s.id, 1, 14); // dinormalisasi ke 2
    store.setSetlistItemEasyLevel(s.id, 1, 'original');
    expect(store.getSetlist(s.id)?.items).toEqual([
      { songId: a.id, offset: 0, easyLevel: 'simple' },
      { songId: a.id, offset: 2, easyLevel: 'original' },
    ]);
    expect(store.getSong(a.id)).toMatchObject({ lastOffset: 0, lastEasyLevel: 'simple' });
    // seperti lagu: ganti kunci/level tidak mengubah updatedAt (urutan daftar tidak lompat saat tampil)
    expect(store.getSetlist(s.id)?.updatedAt).toBe(1000);
    expect(makeStore().getSetlist(s.id)?.items[1]).toEqual({ songId: a.id, offset: 2, easyLevel: 'original' });
  });

  it('getSetlist mengembalikan salinan', () => {
    const { store, a } = setup();
    const s = store.createSetlist({ name: 'S' });
    store.addSetlistItem(s.id, a.id);
    const copy = store.getSetlist(s.id);
    copy?.items.pop();
    expect(store.getSetlist(s.id)?.items).toHaveLength(1);
  });

  it('menghapus lagu menghapus itemnya dari semua setlist', () => {
    const { store, a, b } = setup();
    const s = store.createSetlist({ name: 'S' });
    store.addSetlistItem(s.id, a.id);
    store.addSetlistItem(s.id, b.id);
    store.addSetlistItem(s.id, a.id);
    store.deleteSong(a.id);
    expect(titles(store, s.id)).toEqual(['B']);
  });
});

describe('export & import', () => {
  it('exportData: salinan seluruh data (tanpa draft)', () => {
    const store = makeStore();
    const song = store.createSong(input);
    store.saveDraft({ songId: null, title: 'draft', artist: '', originalKey: 'C', content: 'x' });
    const exported = store.exportData();
    expect(exported).toMatchObject({ version: 1, songs: [{ id: song.id }], setlists: [] });
    expect(exported).not.toHaveProperty('draft');
    exported.songs.pop();
    expect(store.listSongs()).toHaveLength(1);
  });

  it('export lalu import ke perangkat kosong → data sama', () => {
    const a = makeStore();
    const song = a.createSong(input);
    const setlist = a.createSetlist({ name: 'S' });
    a.addSetlistItem(setlist.id, song.id);
    const file = JSON.parse(JSON.stringify(a.exportData()));

    storage = new FakeStorage();
    const b = makeStore();
    const preview = b.previewImport(file);
    expect(preview).toMatchObject({
      ok: true,
      totals: { songs: 1, setlists: 1 },
      summary: { songs: { added: 1, updated: 0, kept: 0 }, setlists: { added: 1, updated: 0, kept: 0 } },
    });
    if (!preview.ok) return;
    b.importData(preview.data);
    expect(makeStore().getSong(song.id)?.content).toBe(input.content);
    expect(makeStore().getSetlist(setlist.id)?.items).toHaveLength(1);
  });

  it('previewImport tidak mengubah apa pun', () => {
    const store = makeStore();
    const writes = storage.writes;
    store.previewImport({ version: 1, songs: [{ id: 'x', content: 'C' }] });
    expect(storage.writes).toBe(writes);
    expect(store.listSongs()).toEqual([]);
  });

  it('file tidak sah / versi lebih baru / data rusak sebagian', () => {
    const store = makeStore();
    expect(store.previewImport('bukan objek')).toEqual({ ok: false, reason: 'invalid' });
    expect(store.previewImport({ songs: [] })).toEqual({ ok: false, reason: 'invalid' });
    expect(store.previewImport({ version: 99, songs: [] })).toEqual({ ok: false, reason: 'newer' });
    const partial = store.previewImport({ version: 1, songs: [{ id: 'x', content: 'C' }, { title: 'tanpa id' }] });
    expect(partial).toMatchObject({ ok: true, dropped: 1, totals: { songs: 1 } });
  });

  it('importData: gabung per id, yang terbaru diedit menang, pengaturan perangkat tetap', () => {
    const store = makeStore();
    const local = store.createSong(input); // updatedAt 1000
    store.updateSettings({ theme: 'light' });
    const file = {
      version: 1,
      songs: [
        { ...store.getSong(local.id), content: 'versi file lebih baru', updatedAt: 5000 },
        { id: 'baru', title: 'Baru', originalKey: 'G', content: 'G', updatedAt: 1 },
      ],
      setlists: [],
      settings: { theme: 'dark', fontSize: 30 },
    };
    const preview = store.previewImport(file);
    if (!preview.ok) throw new Error('harus ok');
    const summary = store.importData(preview.data);
    expect(summary.songs).toEqual({ added: 1, updated: 1, kept: 0 });
    const again = makeStore();
    expect(again.getSong(local.id)?.content).toBe('versi file lebih baru');
    expect(again.getSong('baru')?.title).toBe('Baru');
    expect(again.getSettings()).toMatchObject({ theme: 'light', fontSize: 18 });
  });
});

describe('sourceUrl & lastOffset dari editor', () => {
  it('disimpan saat membuat lagu dan ikut export/import', () => {
    const store = makeStore();
    const song = store.createSong({ ...input, sourceUrl: 'https://contoh.com/lagu', lastOffset: 7 });
    expect(song.sourceUrl).toBe('https://contoh.com/lagu');
    expect(song.lastOffset).toBe(-5);

    const target = makeStore(new FakeStorage());
    const preview = target.previewImport(store.exportData());
    if (!preview.ok) throw new Error('import gagal');
    target.importData(preview.data);
    expect(target.getSong(song.id)?.sourceUrl).toBe('https://contoh.com/lagu');
  });

  it('update tanpa sourceUrl menghapusnya; tanpa lastOffset tidak mengubahnya', () => {
    const store = makeStore();
    const song = store.createSong({ ...input, sourceUrl: 'https://contoh.com/lagu', lastOffset: 2 });
    const updated = store.updateSong(song.id, input);
    expect(updated && 'sourceUrl' in updated).toBe(false);
    expect(updated?.lastOffset).toBe(2);
  });

  it('link bukan https tidak disimpan', () => {
    const song = makeStore().createSong({ ...input, sourceUrl: 'http://contoh.com' });
    expect('sourceUrl' in song).toBe(false);
  });
});
