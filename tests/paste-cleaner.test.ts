import { describe, expect, it } from 'vitest';
import lagu from '../docs/contoh-lagu.txt?raw';
import tempel from '../docs/contoh-tempel.txt?raw';
import { cleanPastedSong, findSongRange, normalizeText } from '../src/core/paste-cleaner';

const lf = (text: string): string => text.replace(/\r\n/g, '\n');
const expected = lf(lagu).slice(lf(lagu).indexOf('Intro:')).replace(/\n+$/, '');

describe('normalizeText', () => {
  it('menyeragamkan ganti baris, NBSP, karakter lebar-nol, dan spasi akhir', () => {
    expect(normalizeText('a\u00A0b  \r\nc\u200B\u200C\u200D\uFEFFd\re\t')).toBe('a b\ncd\ne');
  });

  it('mengubah tab menjadi spasi sampai kolom kelipatan 8', () => {
    expect(normalizeText('C\tG\n12345678\tx')).toBe('C       G\n12345678        x');
  });
});

describe('findSongRange', () => {
  it('null kalau tidak ada baris lagu', () => {
    expect(findSongRange(['Hanya teks biasa', 'tanpa chord'])).toBeNull();
  });
});

describe('cleanPastedSong: docs/contoh-tempel.txt', () => {
  it.each([
    ['\\n', lf(tempel)],
    ['\\r\\n', lf(tempel).replace(/\n/g, '\r\n')],
  ])('membuang sampah di sekitar lagu (%s)', (_name, raw) => {
    const result = cleanPastedSong(raw);
    expect(result.ok).toBe(true);
    expect(result.content).toBe(expected);
    expect(result.removedBefore).toBe(6);
    expect(result.removedAfter).toBe(13);
    expect(result.removedInside).toBe(2);
    expect(result.header).toContain('Do = C');
  });
});

describe('cleanPastedSong: kasus kecil', () => {
  it.each([
    ['Judul\n\nIntro\nC  G  Am  F\nLirik satu dua', true, 'Intro\nC  G  Am  F\nLirik satu dua'],
    ['A\nB\nC\nMenu\n\nA\nAku datang padaMu', true, 'A\nAku datang padaMu'],
    ['C\tG\nKasih setia', true, 'C       G\nKasih setia'],
    ['Menu\nG\nLirik lagu ini\n\nKomentar\nBagus sekali lagunya', true, 'G\nLirik lagu ini'],
    [
      'Menu atas\n[C]Tuhan [G/B]baik\n[Am]sela[F]manya\nKomentar',
      true,
      '[C]Tuhan [G/B]baik\n[Am]sela[F]manya',
    ],
    ['Hanya teks biasa\ntanpa chord', false, 'Hanya teks biasa\ntanpa chord'],
  ])('%j', (input, ok, content) => {
    const result = cleanPastedSong(input);
    expect(result.ok).toBe(ok);
    expect(result.content).toBe(content);
  });
});
