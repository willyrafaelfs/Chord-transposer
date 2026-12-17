import { describe, expect, it } from 'vitest';
import {
  OPEN_STRINGS,
  formatFrets,
  lowestPitchClass,
  noteAt,
  parseFrets,
  soundedPitchClasses,
} from '../src/core/fretboard';

describe('parseFrets & formatFrets', () => {
  it('string 6 karakter, kiri = senar E rendah', () => {
    expect(parseFrets('x32010')).toEqual([null, 3, 2, 0, 1, 0]);
    expect(parseFrets('xx0232')).toEqual([null, null, 0, 2, 3, 2]);
  });

  it.each(['', 'x3201', 'x320100', 'x3201a', 'X32010'])('"%s" tidak valid → error', (shape) => {
    expect(() => parseFrets(shape)).toThrow();
  });

  it('format ringkas kalau semua fret ≤ 9, dipisah spasi kalau ada fret ≥ 10', () => {
    expect(formatFrets([null, 3, 2, 0, 1, 0])).toBe('x32010');
    expect(formatFrets([null, 10, 12, 12, 12, 10])).toBe('x 10 12 12 12 10');
  });
});

describe('nada dari fret', () => {
  it('senar lepas E A D G B e', () => {
    expect(OPEN_STRINGS).toEqual([4, 9, 2, 7, 11, 4]);
  });

  it('nada = (senar lepas + fret) mod 12', () => {
    expect(noteAt(0, 1)).toBe(5); // F
    expect(noteAt(1, 3)).toBe(0); // C
    expect(noteAt(5, 8)).toBe(0); // C
    expect(noteAt(0, 12)).toBe(4); // E satu oktaf
  });

  it('soundedPitchClasses melewati senar x, urut senar rendah → tinggi', () => {
    expect(soundedPitchClasses(parseFrets('x32010'))).toEqual([0, 4, 7, 0, 4]); // C E G C E
    expect(soundedPitchClasses(parseFrets('xx0232'))).toEqual([2, 9, 2, 6]); // D A D F#
  });

  it('lowestPitchClass memakai tinggi nada sebenarnya', () => {
    expect(lowestPitchClass(parseFrets('x20003'))).toBe(11); // G/B → B
    expect(lowestPitchClass(parseFrets('2x0232'))).toBe(6); // D/F# → F#
    // senar E fret 7 (B2) lebih tinggi dari senar A lepas (A2)
    expect(lowestPitchClass([7, 0, null, null, null, null])).toBe(9);
    expect(lowestPitchClass([null, null, null, null, null, null])).toBeNull();
  });
});
