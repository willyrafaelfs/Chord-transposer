import { describe, expect, it } from 'vitest';
import tempel from '../docs/contoh-tempel.txt?raw';
import { cleanPastedSong } from '../src/core/paste-cleaner';
import { extractCapo, extractKeyHint, extractTitleArtist } from '../src/core/song-meta';

describe('extractKeyHint', () => {
  it.each([
    ['Do = C', 'C'],
    ['Do=G', 'G'],
    ['do = f#', 'F#'],
    ['Kunci: Bb', 'Bb'],
    ['Key: Am', 'Am'],
    ['Nada dasar: D', 'D'],
    ['Kunci dasar = Ebm', 'D#m'],
    ['Intro (Do = A)', 'A'],
    ['Chord: D', null],
    ['Dolar = C', null],
  ])('%s → %s', (line, key) => {
    expect(extractKeyHint([line])).toBe(key);
  });
});

describe('extractCapo', () => {
  it.each([
    ['Capo 2', 2],
    ['Capo: 3', 3],
    ['capo 0', null],
    ['Tanpa capo', null],
  ])('%s → %s', (line, capo) => {
    expect(extractCapo([line])).toBe(capo);
  });
});

describe('extractTitleArtist', () => {
  it.each([
    ['Chord Lagu Contoh - Penyanyi Contoh', 'Lagu Contoh', 'Penyanyi Contoh'],
    ['Kunci Gitar Lagu Pagi – Band Contoh', 'Lagu Pagi', 'Band Contoh'],
    ['Lirik dan Chord Lagu Pagi - Band Contoh', 'Lagu Pagi', 'Band Contoh'],
    ['Chord Kunci Gitar Lagu Pagi - Band Contoh', 'Lagu Pagi', 'Band Contoh'],
    ['Lagu Pagi - Band Contoh Chord', 'Lagu Pagi', 'Band Contoh'],
    ['Lagu Pagi (Chord Gitar) - Band Contoh', 'Lagu Pagi', 'Band Contoh'],
    ['Chord Lagu Pagi - Band Contoh | Situs Chord', 'Lagu Pagi', 'Band Contoh'],
    ['Chord Dan - Band Contoh', 'Dan', 'Band Contoh'],
    ['Kunci Gitar Dan Lagi - Band Contoh', 'Dan Lagi', 'Band Contoh'],
    ['Chord & Lirik Pagi Hari - Band Contoh', 'Pagi Hari', 'Band Contoh'],
  ])('%s', (line, title, artist) => {
    expect(extractTitleArtist([line])).toEqual({ title, artist });
  });

  it.each(['Chord Gitar Terbaru', 'chordcontoh.com - Chord Terlengkap', 'Beranda - Kontak'])(
    '%s → null',
    (line) => {
      expect(extractTitleArtist([line])).toBeNull();
    },
  );
});

describe('header docs/contoh-tempel.txt', () => {
  it('memberi kunci, capo, judul, dan artis', () => {
    const { header } = cleanPastedSong(tempel);
    expect(extractKeyHint(header)).toBe('C');
    expect(extractCapo(header)).toBeNull();
    expect(extractTitleArtist(header)).toEqual({ title: 'Lagu Contoh', artist: 'Penyanyi Contoh' });
  });
});
