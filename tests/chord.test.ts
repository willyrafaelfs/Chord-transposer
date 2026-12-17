import { describe, expect, it } from 'vitest';
import { formatChord, isChordToken, parseChord, transposeChord } from '../src/core/chord';
import { parseKey } from '../src/core/keys';
import type { KeyInfo } from '../src/core/keys';

function key(name: string): KeyInfo {
  const info = parseKey(name);
  if (!info) throw new Error(`Kunci tidak valid di test: ${name}`);
  return info;
}

describe('transposeChord — kasus C (06-TEST-CASES.md)', () => {
  it.each([
    ['C', 2, 'D', 'D'],
    ['G/B', 2, 'D', 'A/C#'],
    ['Am', 2, 'D', 'Bm'],
    ['F', 2, 'D', 'G'],
    ['C', 3, 'Eb', 'Eb'],
    ['G/B', 3, 'Eb', 'Bb/D'],
    ['Am', 3, 'Eb', 'Cm'],
    ['E7', 1, 'F', 'F7'],
    ['C#m7', -1, 'B', 'Cm7'],
    ['Bbmaj7', 2, 'C', 'Cmaj7'],
    ['F#m7b5', 1, 'G', 'Gm7b5'],
    ['Dsus4', 5, 'F', 'Gsus4'],
    ['E7(#9)', 2, 'D', 'F#7(#9)'],
    ['Cadd9', -2, 'Bb', 'Bbadd9'],
    ['C', 12, 'C', 'C'],
    ['C', -1, 'B', 'B'],
    ['Am', 0, 'Am', 'Am'],
    ['Em', 5, 'Am', 'Am'],
    ['C', 1, 'Db', 'Db'],
    ['G', 1, 'Db', 'Ab'],
    ['Am', 1, 'Db', 'Bbm'],
    ['Dm', 2, 'Em', 'Em'],
    ['A', 3, 'C', 'C'],
    ['Bb', -1, 'A', 'A'],
    ['E#', 2, 'D', 'G'],
    ['Cb', 2, 'D', 'C#'],
    ['Fb', 1, 'F', 'F'],
    ['E#', 0, 'C', 'E#'],
  ])('%s %i ke kunci %s → %s', (chord, offset, target, expected) => {
    expect(transposeChord(chord, offset, key(target))).toBe(expected);
  });
});

describe('transposeChord — lainnya', () => {
  it('offset 0 mengembalikan teks apa adanya (tidak dinormalkan)', () => {
    expect(transposeChord('Cb/E#', 0, key('C'))).toBe('Cb/E#');
  });

  it('kualitas tidak pernah diubah', () => {
    expect(transposeChord('CM7', 2, key('D'))).toBe('DM7');
    expect(transposeChord('Cmin7', 2, key('D'))).toBe('Dmin7');
    expect(transposeChord('C°7', 3, key('Eb'))).toBe('Eb°7');
  });

  it('teks yang bukan chord dikembalikan apa adanya', () => {
    expect(transposeChord('Aku', 2, key('D'))).toBe('Aku');
    expect(transposeChord('N.C.', 2, key('D'))).toBe('N.C.');
  });
});

describe('isChordToken — kasus D (06-TEST-CASES.md)', () => {
  it.each([
    'C', 'Am', 'G/B', 'F#m7', 'Bbmaj7', 'Csus4', 'Cadd9', 'Bm7b5', 'E7(#9)', 'Bdim', 'Caug', 'C+', 'CM7', 'D5', 'A',
  ])('%s → chord', (token) => {
    expect(isChordToken(token)).toBe(true);
  });

  it.each(['Aku', 'Dia', 'Bila', 'Engkau', 'Bad', 'Do', 'Allah', 'Gereja', 'Bapa', 'Cinta'])(
    '%s → bukan chord',
    (token) => {
      expect(isChordToken(token)).toBe(false);
    },
  );

  it.each(['', 'c', 'H7', 'C/', 'C/H', 'C G', '|', 'x2', 'N.C.'])('"%s" → bukan chord', (token) => {
    expect(isChordToken(token)).toBe(false);
  });
});

describe('parseChord', () => {
  it('memisah root, kualitas, dan bass', () => {
    expect(parseChord('Bbmaj7/D')).toEqual({
      root: 10,
      rootText: 'Bb',
      quality: 'maj7',
      bass: 2,
      bassText: 'D',
    });
  });

  it('chord tanpa bass tidak punya field bass', () => {
    const chord = parseChord('F#m7b5');
    expect(chord).toEqual({ root: 6, rootText: 'F#', quality: 'm7b5' });
    expect(chord).not.toHaveProperty('bass');
  });

  it('ejaan aneh dibaca berdasarkan pitch class', () => {
    expect(parseChord('E#')?.root).toBe(5);
    expect(parseChord('Cb')?.root).toBe(11);
  });

  it('bukan chord → null', () => {
    expect(parseChord('Bad')).toBeNull();
  });
});

describe('formatChord', () => {
  it.each(['C', 'G/B', 'Bbmaj7/D', 'E7(#9)', 'Cb'])('%s kembali utuh setelah parse + format', (text) => {
    const chord = parseChord(text);
    expect(chord).not.toBeNull();
    if (chord) expect(formatChord(chord)).toBe(text);
  });
});
