import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SCHEMA_VERSION, emptyData, isLocalDate, mergeData, mergeSettings, normalizeDraft, normalizeStoredData } from '../src/store/schema';
import type { Settings, Song, StoredData } from '../src/store/schema';

const song: Song = {
  id: 's1',
  title: 'Lagu',
  artist: 'Artis',
  originalKey: 'C',
  content: 'C  G\nTuhan baik',
  lastOffset: 2,
  lastEasyLevel: 'simple',
  createdAt: 100,
  updatedAt: 200,
  lastOpenedAt: 300,
};

const valid: StoredData = {
  version: 1,
  songs: [song],
  setlists: [
    {
      id: 'l1',
      name: 'Acara',
      date: '2026-12-24',
      items: [{ songId: 's1', offset: -2, easyLevel: 'easiest' }],
      createdAt: 1,
      updatedAt: 2,
    },
  ],
  settings: { ...DEFAULT_SETTINGS, fontSize: 22, theme: 'light' },
};

describe('emptyData', () => {
  it('versi 1, tanpa lagu/setlist, pengaturan default', () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(emptyData()).toEqual({ version: 1, songs: [], setlists: [], settings: DEFAULT_SETTINGS });
  });

  it('pengaturan default sesuai 02-ARSITEKTUR.md', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      fontSize: 18,
      fitToScreen: true,
      showOriginalChord: true,
      defaultEasyLevel: 'simple',
      scrollSpeed: 20,
      theme: 'dark',
    });
  });
});

describe('normalizeStoredData', () => {
  it('data valid diterima utuh', () => {
    expect(normalizeStoredData(structuredClone(valid))).toEqual({ ok: true, data: valid, dropped: 0 });
  });

  it('isi lagu tidak pernah diubah (spasi & baris dipertahankan)', () => {
    const content = '  C      G/B  \r\n\tTuhan baik  \n\n';
    const result = normalizeStoredData({ ...valid, songs: [{ ...song, content }] });
    expect(result.ok && result.data.songs[0].content).toBe(content);
  });

  it.each([null, 'teks', 42, [], { songs: [] }, { version: '1' }])('bukan data aplikasi → invalid (%j)', (raw) => {
    expect(normalizeStoredData(raw)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('versi lebih baru → newer (tidak boleh ditimpa)', () => {
    expect(normalizeStoredData({ ...valid, version: 2 })).toEqual({ ok: false, reason: 'newer' });
  });

  it('field yang hilang diisi default', () => {
    const result = normalizeStoredData({ version: 1 });
    expect(result).toEqual({ ok: true, data: emptyData(), dropped: 0 });
  });

  it('lagu dengan field opsional hilang/salah tipe diisi default', () => {
    const result = normalizeStoredData({
      version: 1,
      songs: [{ id: 's2', content: 'Am', createdAt: 50 }],
    });
    expect(result.ok && result.data.songs[0]).toEqual({
      id: 's2',
      title: '',
      originalKey: 'C',
      content: 'Am',
      lastOffset: 0,
      lastEasyLevel: 'simple',
      createdAt: 50,
      updatedAt: 50,
      lastOpenedAt: 50,
    });
  });

  it('kunci asli dinormalkan, lastOffset dinormalkan ke −5..+6', () => {
    const result = normalizeStoredData({ version: 1, songs: [{ ...song, originalKey: 'A#m', lastOffset: 11 }] });
    expect(result.ok && result.data.songs[0].originalKey).toBe('Bbm');
    expect(result.ok && result.data.songs[0].lastOffset).toBe(-1);
  });

  it('artis kosong tidak disimpan sebagai field', () => {
    const result = normalizeStoredData({ version: 1, songs: [{ ...song, artist: '' }] });
    expect(result.ok && result.data.songs[0]).not.toHaveProperty('artist');
  });

  it('lagu tanpa id atau tanpa content (string) dibuang dan dihitung', () => {
    const result = normalizeStoredData({
      version: 1,
      songs: [song, { title: 'tanpa id', content: 'C' }, { id: 'x' }, 'bukan objek'],
    });
    expect(result.ok && result.data.songs.map((s) => s.id)).toEqual(['s1']);
    expect(result.ok && result.dropped).toBe(3);
  });

  it('setlist dan item yang rusak dibuang dan dihitung', () => {
    const result = normalizeStoredData({
      version: 1,
      setlists: [
        { id: 'l1', name: 'A', items: [{ songId: 's1' }, { offset: 1 }] },
        { name: 'tanpa id' },
      ],
    });
    expect(result.ok && result.data.setlists).toEqual([
      { id: 'l1', name: 'A', items: [{ songId: 's1', offset: 0, easyLevel: 'simple' }], createdAt: 0, updatedAt: 0 },
    ]);
    expect(result.ok && result.dropped).toBe(2);
  });

  it('pengaturan yang salah tipe/nilai diganti default per field', () => {
    const result = normalizeStoredData({
      version: 1,
      settings: { fontSize: 'besar', fitToScreen: false, theme: 'ungu', defaultEasyLevel: 'easiest', scrollSpeed: -5 },
    });
    expect(result.ok && result.data.settings).toEqual({
      ...DEFAULT_SETTINGS,
      fitToScreen: false,
      defaultEasyLevel: 'easiest',
    });
  });
});

describe('normalizeDraft', () => {
  it('draft valid diterima', () => {
    const draft = { songId: null, title: 'A', artist: '', originalKey: 'G', content: 'G', savedAt: 5 };
    expect(normalizeDraft(draft)).toEqual(draft);
  });

  it.each([null, 'x', { songId: 5 }, { songId: null, content: 1 }])('draft rusak → null (%j)', (raw) => {
    expect(normalizeDraft(raw)).toBeNull();
  });
});

describe('mergeSettings', () => {
  it('menggabungkan perubahan sebagian', () => {
    expect(mergeSettings(DEFAULT_SETTINGS, { theme: 'light', fitToScreen: false })).toEqual({
      ...DEFAULT_SETTINGS,
      theme: 'light',
      fitToScreen: false,
    });
  });

  it('angka di luar rentang dijepit, pecahan dibulatkan', () => {
    expect(mergeSettings(DEFAULT_SETTINGS, { fontSize: 40, scrollSpeed: 1 })).toMatchObject({ fontSize: 32, scrollSpeed: 5 });
    expect(mergeSettings(DEFAULT_SETTINGS, { fontSize: 8, scrollSpeed: 200 })).toMatchObject({ fontSize: 12, scrollSpeed: 80 });
    expect(mergeSettings(DEFAULT_SETTINGS, { fontSize: 19.6 })).toMatchObject({ fontSize: 20 });
  });

  it('nilai tidak sah diabaikan (nilai lama tetap)', () => {
    const current = { ...DEFAULT_SETTINGS, theme: 'light' as const, fontSize: 22 };
    const bad = { theme: 'biru', fontSize: Number.NaN, defaultEasyLevel: 'gampang', showOriginalChord: 'ya' };
    expect(mergeSettings(current, bad as unknown as Partial<Settings>)).toEqual(current);
  });

  it('tidak mengubah objek asal', () => {
    const current = { ...DEFAULT_SETTINGS };
    mergeSettings(current, { fontSize: 24 });
    expect(current).toEqual(DEFAULT_SETTINGS);
  });
});

describe('isLocalDate', () => {
  it.each([
    ['2026-12-20', true],
    ['2024-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['20-12-2026', false],
    ['2026-1-5', false],
    ['', false],
  ])('%s → %s', (value, ok) => {
    expect(isLocalDate(value)).toBe(ok);
  });

  it('bukan string → false', () => {
    expect(isLocalDate(20261220)).toBe(false);
  });
});

describe('mergeData (import, gabung per id)', () => {
  const mk = (id: string, updatedAt: number, extra: Partial<Song> = {}): Song => ({
    ...song,
    id,
    title: `Lagu ${id}`,
    createdAt: 1,
    updatedAt,
    lastOpenedAt: updatedAt,
    ...extra,
  });
  const data = (songs: Song[], setlists: StoredData['setlists'] = [], settings = DEFAULT_SETTINGS): StoredData => ({
    version: 1,
    songs,
    setlists,
    settings,
  });

  it('lagu baru ditambahkan, yang tidak ada di file tidak dihapus', () => {
    const { data: merged, summary } = mergeData(data([mk('a', 10)]), data([mk('b', 5)]));
    expect(merged.songs.map((s) => s.id)).toEqual(['a', 'b']);
    expect(summary.songs).toEqual({ added: 1, updated: 0, kept: 0 });
  });

  it('id sama: versi file dipakai hanya kalau lebih baru diedit (updatedAt)', () => {
    const current = data([mk('a', 10, { content: 'lama' }), mk('b', 10, { content: 'HP' })]);
    const incoming = data([mk('a', 20, { content: 'baru' }), mk('b', 5, { content: 'file lama' })]);
    const { data: merged, summary } = mergeData(current, incoming);
    expect(merged.songs.map((s) => s.content)).toEqual(['baru', 'HP']);
    expect(summary.songs).toEqual({ added: 0, updated: 1, kept: 1 });
  });

  it('updatedAt sama → data di HP dipertahankan', () => {
    const { data: merged, summary } = mergeData(data([mk('a', 10, { content: 'HP' })]), data([mk('a', 10, { content: 'file' })]));
    expect(merged.songs[0].content).toBe('HP');
    expect(summary.songs.kept).toBe(1);
  });

  it('setlist digabung dengan aturan yang sama', () => {
    const sl = (id: string, updatedAt: number, name: string) => ({ id, name, items: [], createdAt: 1, updatedAt });
    const { data: merged, summary } = mergeData(
      data([], [sl('x', 10, 'HP'), sl('y', 10, 'HP')]),
      data([], [sl('x', 20, 'File'), sl('y', 1, 'File lama'), sl('z', 1, 'Baru')]),
    );
    expect(merged.setlists.map((s) => s.name)).toEqual(['File', 'HP', 'Baru']);
    expect(summary.setlists).toEqual({ added: 1, updated: 1, kept: 1 });
  });

  it('item setlist yang lagunya tidak ada di mana pun dibuang', () => {
    const items = [
      { songId: 'a', offset: 0, easyLevel: 'simple' as const },
      { songId: 'hilang', offset: 2, easyLevel: 'simple' as const },
    ];
    const { data: merged, summary } = mergeData(
      data([mk('a', 1)]),
      data([], [{ id: 'x', name: 'S', items, createdAt: 1, updatedAt: 1 }]),
    );
    expect(merged.setlists[0].items.map((i) => i.songId)).toEqual(['a']);
    expect(summary.droppedItems).toBe(1);
  });

  it('pengaturan HP ini dipertahankan', () => {
    const mine = { ...DEFAULT_SETTINGS, theme: 'light' as const };
    const theirs = { ...DEFAULT_SETTINGS, fontSize: 30 };
    expect(mergeData(data([], [], mine), data([], [], theirs)).data.settings).toEqual(mine);
  });

  it('tidak mengubah input', () => {
    const current = data([mk('a', 10)]);
    const incoming = data([mk('a', 20), mk('b', 1)]);
    const before = structuredClone([current, incoming]);
    mergeData(current, incoming);
    expect([current, incoming]).toEqual(before);
  });
});

describe('sourceUrl (kasus N)', () => {
  const load = (sourceUrl: unknown): Song => {
    const result = normalizeStoredData({ ...emptyData(), songs: [{ ...song, sourceUrl }] });
    if (!result.ok) throw new Error('data tidak terbaca');
    return result.data.songs[0];
  };

  it('https dipertahankan, tanpa fragmen sorotan Chrome', () => {
    expect(load('https://contoh.com/lagu').sourceUrl).toBe('https://contoh.com/lagu');
    expect(load('https://contoh.com/lagu#:~:text=Lirik').sourceUrl).toBe('https://contoh.com/lagu');
  });

  it.each([
    ['http', 'http://contoh.com/lagu'],
    ['javascript', 'javascript:alert(1)'],
    ['terlalu panjang', `https://${'a'.repeat(2100)}`],
    ['bukan string', 7],
    ['tidak ada (data lama)', undefined],
  ])('dibuang: %s', (_name, value) => {
    const loaded = load(value);
    expect(loaded.id).toBe(song.id);
    expect('sourceUrl' in loaded).toBe(false);
  });

  it('draft menyimpan sourceUrl, lastOffset, dan capo', () => {
    const draft = {
      songId: null, title: '', artist: '', originalKey: 'C', content: 'C', savedAt: 1,
      sourceUrl: 'https://contoh.com/lagu', lastOffset: 2, capo: 2,
    };
    expect(normalizeDraft(draft)).toEqual(draft);
    expect(normalizeDraft({ ...draft, sourceUrl: 'x', lastOffset: 'y', capo: 0 })).toEqual({
      songId: null, title: '', artist: '', originalKey: 'C', content: 'C', savedAt: 1,
    });
  });
});
