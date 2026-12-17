import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SCHEMA_VERSION, emptyData, isLocalDate, mergeSettings, normalizeDraft, normalizeStoredData } from '../src/store/schema';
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
