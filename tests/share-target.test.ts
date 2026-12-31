import { describe, expect, it } from 'vitest';
import manifest from '../public/manifest.webmanifest?raw';
import { parseShareParams, planShare, setPendingShare, takePendingShare } from '../src/ui/platform/share-target';
import type { SharedContent } from '../src/ui/platform/share-target';

const PAGE = 'https://contoh.com/lagu';

function search(title?: string, text?: string, url?: string): string {
  const params = new URLSearchParams();
  if (title !== undefined) params.set('share_title', title);
  if (text !== undefined) params.set('share_text', text);
  if (url !== undefined) params.set('share_url', url);
  return `?${params}`;
}

describe('parseShareParams (kasus L)', () => {
  it.each([
    ['tanpa parameter', ''],
    ['parameter lain saja', '?foo=1'],
    ['semua kosong', search('  ', '')],
  ])('null: %s', (_name, query) => {
    expect(parseShareParams(query)).toBeNull();
  });

  it.each<[string, string, SharedContent]>([
    ['judul + url', search('Chord Lagu Pagi - Band Contoh | Situs', undefined, PAGE),
      { title: 'Chord Lagu Pagi - Band Contoh | Situs', text: '', url: PAGE }],
    ['link di text', search(undefined, PAGE), { title: '', text: '', url: PAGE }],
    ['teks berkutip + link sorotan', search(undefined, `"C  G\nLirik lagu ini"\n${PAGE}#:~:text=Lirik%20lagu`),
      { title: '', text: 'C  G\nLirik lagu ini', url: PAGE }],
    ['teks saja', search(undefined, 'C  G\nLirik lagu ini'), { title: '', text: 'C  G\nLirik lagu ini' }],
    ['url terpisah menang', search(undefined, 'https://contoh.com/a', 'https://contoh.com/b'),
      { title: '', text: '', url: 'https://contoh.com/b' }],
    ['link di ujung baris judul', search(undefined, `Chord Lagu Pagi ${PAGE}`),
      { title: '', text: 'Chord Lagu Pagi', url: PAGE }],
    ['bukan https', search(undefined, undefined, 'http://contoh.com/lagu'), { title: '', text: '' }],
    ['spasi awal baris pertama tetap', search(undefined, '\n   C   G\nLirik lagu ini\n'),
      { title: '', text: '   C   G\nLirik lagu ini' }],
  ])('%s', (_name, query, expected) => {
    expect(parseShareParams(query)).toStrictEqual(expected);
  });
});

describe('planShare', () => {
  const song: SharedContent = { title: '', text: 'C  G\nLirik lagu ini' };
  const link: SharedContent = { title: '', text: '', url: PAGE };

  it('teks ber-chord = lagu, tanpa chord + url = link, selain itu kosong', () => {
    expect(planShare(song, '').kind).toBe('song');
    expect(planShare(link, '').kind).toBe('link');
    expect(planShare({ title: 'x', text: 'halo saja' }, '').kind).toBe('empty');
  });

  it('bertanya hanya kalau draft berisi lagu yang berbeda', () => {
    expect(planShare(song, '').draft).toBe('apply');
    expect(planShare(song, 'Am\nLagu lain').draft).toBe('ask');
    expect(planShare(link, 'Am\nLagu lain').draft).toBe('ask');
    expect(planShare(song, 'C  G\nLirik lagu ini').draft).toBe('keep');
  });

  it('tidak bertanya kalau tidak ada yang bisa dipakai', () => {
    expect(planShare({ title: 'x', text: '' }, 'Am\nLagu lain').draft).toBe('keep');
  });
});

describe('kiriman tertunda', () => {
  it('hanya bisa diambil sekali', () => {
    setPendingShare({ title: 'a', text: '' });
    expect(takePendingShare()).toEqual({ title: 'a', text: '' });
    expect(takePendingShare()).toBeNull();
  });
});

describe('manifest', () => {
  it('mendaftarkan share_target GET', () => {
    expect(JSON.parse(manifest).share_target).toEqual({
      action: './',
      method: 'GET',
      params: { title: 'share_title', text: 'share_text', url: 'share_url' },
    });
  });
});
