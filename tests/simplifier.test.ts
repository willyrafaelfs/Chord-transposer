import { describe, expect, it } from 'vitest';
import { isSafeSubstitute } from '../src/core/simplifier';

describe('aturan pengaman — kasus G (06-TEST-CASES.md)', () => {
  it.each([
    ['Bm', 'B', false], // minor → mayor
    ['A', 'Am', false], // mayor → minor
    ['Bm7b5', 'Bm', false], // kwint berubah
    ['Esus4', 'E', false], // sus dibuang
    ['A/C#', 'A', true],
    ['F#m7', 'F#m', true],
    ['F', 'Fmaj7', true],
  ])('%s → %s: %s', (original, candidate, safe) => {
    expect(isSafeSubstitute(original, candidate)).toBe(safe);
  });
});

describe('aturan pengaman — lainnya (§7.2)', () => {
  it('root harus sama (per pitch class)', () => {
    expect(isSafeSubstitute('C', 'G')).toBe(false);
    expect(isSafeSubstitute('C#m', 'Dbm7')).toBe(true);
  });

  it('power chord: sah untuk mayor/minor dengan kwint perfect', () => {
    expect(isSafeSubstitute('Bb', 'Bb5')).toBe(true);
    expect(isSafeSubstitute('F#m7', 'F#5')).toBe(true);
    expect(isSafeSubstitute('Bb/D', 'Bb5')).toBe(true);
  });

  it('power chord: tidak sah untuk sus, dim, aug, atau root berbeda', () => {
    expect(isSafeSubstitute('Esus4', 'E5')).toBe(false);
    expect(isSafeSubstitute('Dsus2', 'D5')).toBe(false);
    expect(isSafeSubstitute('Bdim', 'B5')).toBe(false);
    expect(isSafeSubstitute('Bm7b5', 'B5')).toBe(false);
    expect(isSafeSubstitute('Caug', 'C5')).toBe(false);
    expect(isSafeSubstitute('C', 'G5')).toBe(false);
  });

  it('sus tidak boleh berubah jenis', () => {
    expect(isSafeSubstitute('Dsus4', 'Dsus2')).toBe(false);
    expect(isSafeSubstitute('D7sus4', 'Dsus4')).toBe(true);
  });

  it('teks bukan chord → tidak sah', () => {
    expect(isSafeSubstitute('Aku', 'A')).toBe(false);
    expect(isSafeSubstitute('A', 'Aku')).toBe(false);
  });
});
