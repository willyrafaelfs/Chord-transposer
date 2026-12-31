import { describe, expect, it } from 'vitest';
import lagu from '../docs/contoh-lagu.txt?raw';
import { detectKey } from '../src/core/key-detect';
import { parseSong } from '../src/core/parser';

const detect = (text: string) => detectKey(parseSong(text).lines);

describe('detectKey', () => {
  it.each([
    ['C  G  Am  F', 'C', 'low'],
    ['Am  F  C  G', 'Am', 'low'],
    ['G  D  Em  C', 'G', 'low'],
    ['D  A  Bm  G', 'D', 'low'],
    ['Em  C  G  D', 'Em', 'low'],
    ['E  B  C#m  A', 'E', 'low'],
    ['Bb  F  Gm  Eb', 'Bb', 'low'],
    ['A  E/G#  F#m  D', 'A', 'low'],
    ['Cm  Ab  Eb  Bb', 'Cm', 'low'],
    ['F  Bb  C  F', 'F', 'high'],
    ['Dm  Bb  C  A7  Dm', 'Dm', 'high'],
    ['G/B  C  D  G', 'G', 'high'],
    ['C  Am  F  G7  C', 'C', 'high'],
    ['Dsus4  D', 'D', 'high'],
    ['C', 'C', 'high'],
  ])('%s → %s (%s)', (text, key, confidence) => {
    expect(detect(text)).toMatchObject({ key, confidence });
  });

  it('null kalau tidak ada chord', () => {
    expect(detect('hanya lirik saja')).toBeNull();
  });

  it('docs/contoh-lagu.txt → C (high)', () => {
    expect(detect(lagu)).toMatchObject({ key: 'C', confidence: 'high' });
  });
});
