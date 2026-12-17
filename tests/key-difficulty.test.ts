import { describe, expect, it } from 'vitest';
import { countHardChords, difficultyFromCount, keyDifficulty } from '../src/core/key-difficulty';
import { keysOfMode, parseKey } from '../src/core/keys';
import type { KeyInfo } from '../src/core/keys';
import { parseSong } from '../src/core/parser';
import type { PlayedChord } from '../src/core/simplifier';

const key = (name: string): KeyInfo => {
  const info = parseKey(name);
  if (!info) throw new Error(name);
  return info;
};

const SONG = parseSong('C  G  Am  F').lines;

describe('lencana kesulitan — kasus H (06-TEST-CASES.md)', () => {
  it.each([
    ['C', 'original', 2],
    ['G', 'original', 1],
    ['D', 'original', 2],
    ['Eb', 'original', 3],
    ['Eb', 'simple', 1],
  ] as const)('kunci %s, level %s → %i', (target, level, badge) => {
    expect(keyDifficulty(SONG, key('C'), level).get(target)).toBe(badge);
  });

  it.each([
    ['C', 'original', 1], // F
    ['G', 'original', 0],
    ['D', 'original', 1], // Bm
    ['Eb', 'original', 4],
    ['Eb', 'simple', 0],
  ] as const)('kunci %s, level %s → %i chord level 3', (target, level, count) => {
    const offset = key(target).root - key('C').root;
    expect(countHardChords(SONG, offset, key(target), level)).toBe(count);
  });
});

describe('difficultyFromCount (§7.5)', () => {
  it.each([
    [0, 1],
    [1, 2],
    [2, 2],
    [3, 3],
    [9, 3],
  ] as const)('%i chord level 3 → lencana %i', (count, badge) => {
    expect(difficultyFromCount(count)).toBe(badge);
  });
});

describe('keyDifficulty', () => {
  it('berisi 12 kunci dengan mode yang sama dengan kunci asli, urut dari C', () => {
    expect([...keyDifficulty(SONG, key('C'), 'original').keys()]).toEqual(keysOfMode(false).map((k) => k.name));
    expect([...keyDifficulty(parseSong('Am  Dm  E').lines, key('Am'), 'simple').keys()]).toEqual(
      keysOfMode(true).map((k) => k.name),
    );
  });

  it('lagu tanpa chord → semua kunci mudah', () => {
    const result = keyDifficulty(parseSong('Hanya lirik').lines, key('C'), 'original');
    expect([...result.values()].every((v) => v === 1)).toBe(true);
  });

  it('chord yang sama dihitung sekali', () => {
    const offset = 0;
    expect(countHardChords(parseSong('F  F  (F)\nF  Bb').lines, offset, key('C'), 'original')).toBe(2);
  });

  it('dihitung dari chord yang dimainkan', () => {
    // Level original: Bb (barre) dan Bb/D (tanpa bentuk, dianggap level 3) → 2.
    expect(countHardChords(parseSong('Bb  Bb/D').lines, 0, key('Bb'), 'original')).toBe(2);
    // Level simple: Bb/D dimainkan Bb mini (level 2) → 0.
    expect(countHardChords(parseSong('Bb  Bb/D').lines, 0, key('Bb'), 'simple')).toBe(0);
    // Level easiest di kunci C#: C# dan C#/F dimainkan C#5 (level 1) → 0.
    expect(countHardChords(parseSong('C  C/E').lines, 1, key('C#'), 'easiest')).toBe(0);
  });

  it('memakai cache bersama kalau dioper', () => {
    const cache = new Map<string, PlayedChord>();
    keyDifficulty(SONG, key('C'), 'simple', cache);
    expect(cache.has('simple|Bb')).toBe(true);
    expect(cache.has('original|Bb')).toBe(false);
  });

  it('chord minor dihitung di kunci minor', () => {
    const result = keyDifficulty(parseSong('Am  Dm  E').lines, key('Am'), 'original');
    expect(result.get('Am')).toBe(1);
    expect(result.get('Bm')).toBe(2); // Bm & F# barre, Em mudah
  });
});
