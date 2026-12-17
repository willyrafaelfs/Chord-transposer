import { describe, expect, it } from 'vitest';
import { FLAT, SHARP, noteToPc, pcToName, toPitchClass } from '../src/core/notes';

describe('noteToPc — kasus A (06-TEST-CASES.md)', () => {
  it.each([
    ['C', 0],
    ['C#', 1],
    ['Db', 1],
    ['E#', 5],
    ['B#', 0],
    ['Cb', 11],
    ['Fb', 4],
    ['Bb', 10],
  ])('%s → %i', (note, pc) => {
    expect(noteToPc(note)).toBe(pc);
  });
});

describe('noteToPc — lainnya', () => {
  it('membaca semua huruf A–G', () => {
    expect(['C', 'D', 'E', 'F', 'G', 'A', 'B'].map(noteToPc)).toEqual([0, 2, 4, 5, 7, 9, 11]);
  });

  it('setiap # tambah 1 dan setiap b kurang 1 (mod 12)', () => {
    expect(noteToPc('C##')).toBe(2);
    expect(noteToPc('Cbb')).toBe(10);
  });

  it.each(['', 'H', 'c', 'Cx', 'C m', 'Am'])('"%s" bukan nama nada → null', (text) => {
    expect(noteToPc(text)).toBeNull();
  });
});

describe('pcToName', () => {
  it('tabel SHARP dan FLAT sesuai §1', () => {
    expect(SHARP).toEqual(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']);
    expect(FLAT).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']);
  });

  it('memakai tabel sesuai accidental', () => {
    expect(pcToName(1, 'sharp')).toBe('C#');
    expect(pcToName(1, 'flat')).toBe('Db');
    expect(pcToName(10, 'sharp')).toBe('A#');
    expect(pcToName(10, 'flat')).toBe('Bb');
    expect(pcToName(4, 'flat')).toBe('E');
  });
});

describe('toPitchClass', () => {
  it.each([
    [0, 0],
    [12, 0],
    [13, 1],
    [-1, 11],
    [-12, 0],
    [-13, 11],
  ])('%i → %i (selalu positif)', (n, pc) => {
    expect(toPitchClass(n)).toBe(pc);
  });
});
