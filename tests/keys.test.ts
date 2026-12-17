import { describe, expect, it } from 'vitest';
import {
  ALL_KEYS,
  MAJOR_KEY_NAMES,
  MINOR_KEY_NAMES,
  formatOffset,
  keyInfoText,
  keyOffset,
  keysOfMode,
  normalizeOffset,
  parseKey,
  transposeKey,
} from '../src/core/keys';
import type { KeyInfo } from '../src/core/keys';

function key(name: string): KeyInfo {
  const info = parseKey(name);
  if (!info) throw new Error(`Kunci tidak valid di test: ${name}`);
  return info;
}

describe('aturan kres/mol — kasus B (06-TEST-CASES.md)', () => {
  it.each(['C', 'D', 'E', 'F#', 'G', 'A', 'B', 'Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m'])(
    '%s → SHARP',
    (name) => {
      expect(key(name).accidental).toBe('sharp');
    },
  );

  it.each(['Db', 'Eb', 'F', 'Ab', 'Bb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm'])('%s → FLAT', (name) => {
    expect(key(name).accidental).toBe('flat');
  });
});

describe('normalisasi kunci asli — kasus B', () => {
  it.each([
    ['C#', 'Db'],
    ['Gb', 'F#'],
    ['A#m', 'Bbm'],
    ['Ebm', 'D#m'],
  ])('%s → %s', (input, expected) => {
    expect(key(input).name).toBe(expected);
  });

  it('mengisi root dan minor', () => {
    expect(parseKey('A#m')).toEqual({ name: 'Bbm', root: 10, minor: true, accidental: 'flat' });
    expect(parseKey('Gb')).toEqual({ name: 'F#', root: 6, minor: false, accidental: 'sharp' });
  });

  it('kunci yang sudah normal tidak berubah', () => {
    for (const name of [...MAJOR_KEY_NAMES, ...MINOR_KEY_NAMES]) {
      expect(key(name).name).toBe(name);
    }
  });

  it('mengabaikan spasi di awal/akhir', () => {
    expect(key('  Bb ').name).toBe('Bb');
  });

  it.each(['', 'H', 'c', 'Cmaj', 'Am7', 'C m', 'Cmin'])('"%s" bukan kunci → null', (input) => {
    expect(parseKey(input)).toBeNull();
  });
});

describe('offset — kasus B', () => {
  it.each([
    ['C', 'D', 2],
    ['C', 'Bb', -2],
    ['C', 'F#', 6],
    ['C', 'B', -1],
    ['C', 'C', 0],
  ])('%s → %s = %i', (from, to, offset) => {
    expect(keyOffset(key(from), key(to))).toBe(offset);
  });

  it.each([
    [0, 0],
    [6, 6],
    [-5, -5],
    [7, -5],
    [-6, 6],
    [11, -1],
    [12, 0],
    [-12, 0],
    [-1, -1],
    [13, 1],
  ])('normalizeOffset(%i) = %i (rentang −5..+6)', (input, expected) => {
    expect(normalizeOffset(input)).toBe(expected);
  });

  it('tombol +½ dari +6 menjadi −5, tombol −½ dari −5 menjadi +6', () => {
    expect(normalizeOffset(6 + 1)).toBe(-5);
    expect(normalizeOffset(-5 - 1)).toBe(6);
  });
});

describe('daftar kunci', () => {
  it('24 kunci: 12 mayor + 12 minor sesuai tabel §2', () => {
    expect(MAJOR_KEY_NAMES).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
    expect(MINOR_KEY_NAMES).toEqual(['Cm', 'C#m', 'Dm', 'D#m', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm']);
    expect(ALL_KEYS.map((k) => k.name)).toEqual([...MAJOR_KEY_NAMES, ...MINOR_KEY_NAMES]);
  });

  it('keysOfMode memberi 12 kunci sejenis, urut pitch class', () => {
    const majors = keysOfMode(false);
    const minors = keysOfMode(true);
    expect(majors.map((k) => k.name)).toEqual(MAJOR_KEY_NAMES);
    expect(minors.map((k) => k.name)).toEqual(MINOR_KEY_NAMES);
    expect(majors.map((k) => k.root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(minors.every((k) => k.minor)).toBe(true);
  });
});

describe('transposeKey', () => {
  it('menggeser kunci dan mempertahankan jenisnya', () => {
    expect(transposeKey(key('C'), 2).name).toBe('D');
    expect(transposeKey(key('C'), -2).name).toBe('Bb');
    expect(transposeKey(key('C'), 1).name).toBe('Db');
    expect(transposeKey(key('Am'), 1).name).toBe('Bbm');
    expect(transposeKey(key('Am'), -2).name).toBe('Gm');
    expect(transposeKey(key('Em'), 12).name).toBe('Em');
  });
});

describe('formatOffset & keyInfoText — §2 (teks info)', () => {
  it.each([
    [2, '+2'],
    [-2, '−2'],
    [6, '+6'],
    [-1, '−1'],
    [0, '0'],
    [11, '−1'],
  ])('formatOffset(%i) = %s', (offset, text) => {
    expect(formatOffset(offset)).toBe(text);
  });

  it.each([
    ['C', 2, 'Asli C → Sekarang D (+2)'],
    ['C', -2, 'Asli C → Sekarang Bb (−2)'],
    ['C', 6, 'Asli C → Sekarang F# (+6)'],
    ['C', 11, 'Asli C → Sekarang B (−1)'],
    ['Am', 1, 'Asli Am → Sekarang Bbm (+1)'],
    ['C', 0, 'Kunci asli: C'],
    ['C', 12, 'Kunci asli: C'],
  ])('%s %i → %s', (original, offset, text) => {
    expect(keyInfoText(key(original), offset)).toBe(text);
  });
});
