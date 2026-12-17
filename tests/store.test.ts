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
