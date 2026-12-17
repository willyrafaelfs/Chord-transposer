import { describe, expect, it } from 'vitest';
import { parseKey } from '../src/core/keys';
import type { KeyInfo } from '../src/core/keys';
import { parseSong } from '../src/core/parser';
import type { ChordToken, ParsedLine } from '../src/core/parser';
import { alignChordTokens, chordLineToString, transposeSong } from '../src/core/transposer';

function key(name: string): KeyInfo {
  const info = parseKey(name);
  if (!info) throw new Error(`Kunci tidak valid di test: ${name}`);
  return info;
}

function lineText(line: ParsedLine): string {
  if (line.kind === 'chords') return chordLineToString(line.tokens);
  if (line.kind === 'lyric') return line.text;
  return '';
}

function transposeText(text: string, offset: number, target: string): string[] {
  return transposeSong(parseSong(text).lines, offset, key(target)).map(lineText);
}

describe('transpose baris & perataan — kasus F (06-TEST-CASES.md)', () => {
  it.each([
    ['C      G/B    Am', 2, 'D', 'D      A/C#   Bm'],
    ['C G/B Am', 2, 'D', 'D A/C# Bm'],
    ['Intro: C  G/B  Am  F', 3, 'Eb', 'Intro: Eb Bb/D Cm  Ab'],
    ['C       G/B       Am       F', 2, 'D', 'D       A/C#      Bm       G'],
  ])('%j %i ke %s → %j', (line, offset, target, expected) => {
    expect(transposeText(line, offset, target)).toEqual([expected]);
  });
});

describe('format inline — kasus F', () => {
  it.each([
    [0, 'C', 'C     G/B'],
    [2, 'D', 'D     A/C#'],
  ])('[C]Tuhan [G/B]baik %i ke %s', (offset, target, chordLine) => {
    expect(transposeText('[C]Tuhan [G/B]baik', offset, target)).toEqual([chordLine, 'Tuhan baik']);
  });
});

describe('transposeSong — lainnya', () => {
  it('baris lirik dan blank tidak pernah berubah', () => {
    const lines = parseSong('C  G\n  Aku cinta pada-Mu  \n\nAm').lines;
    const result = transposeSong(lines, 5, key('F'));
    expect(result[1]).toEqual({ kind: 'lyric', text: '  Aku cinta pada-Mu  ' });
    expect(result[2]).toEqual({ kind: 'blank' });
  });

  it('label dan simbol tidak diubah, ikut disusun ulang', () => {
    expect(transposeText('| C . . . | G . . . |', 2, 'D')).toEqual(['| D . . . | A . . . |']);
    expect(transposeText('C G Am F N.C.', 1, 'Db')).toEqual(['Db Ab Bbm Gb N.C.']);
    expect(transposeText('Verse 1 C G', 2, 'D')).toEqual(['Verse 1 D A']);
  });

  it('kurung di sekitar chord dipertahankan', () => {
    expect(transposeText('(C  G)  x2', 2, 'D')).toEqual(['(D  A)  x2']);
    expect(transposeText('(G/B)', 2, 'D')).toEqual(['(A/C#)']);
    expect(transposeText('E7(#9)', 2, 'D')).toEqual(['F#7(#9)']);
  });

  it('offset 0 tidak mengubah teks apa pun', () => {
    const text = 'Intro: C  G/B  Am  F   x2\nC              G/B\nPagi ini kubuka jendela';
    expect(transposeText(text, 0, 'C')).toEqual(text.split('\n'));
  });

  it('chord di token ikut diperbarui', () => {
    const [line] = transposeSong(parseSong('G/B').lines, 2, key('D'));
    expect(line).toEqual({
      kind: 'chords',
      tokens: [{ col: 0, text: 'A/C#', chord: { root: 9, rootText: 'A', quality: '', bass: 1, bassText: 'C#' } }],
    });
  });

  it('tidak mengubah input', () => {
    const lines = parseSong('C  G/B').lines;
    const copy = structuredClone(lines);
    transposeSong(lines, 2, key('D'));
    expect(lines).toEqual(copy);
  });
});

describe('alignChordTokens — §6', () => {
  const token = (col: number, text: string): ChordToken => ({ col, text, chord: null });

  it('token tetap di kolom asli kalau tidak tertabrak', () => {
    expect(alignChordTokens([token(0, 'D'), token(7, 'A/C#')]).map((t) => t.col)).toEqual([0, 7]);
  });

  it('token yang tertabrak digeser, minimal 1 spasi pemisah', () => {
    expect(alignChordTokens([token(0, 'C#m7'), token(2, 'D'), token(4, 'E')]).map((t) => t.col)).toEqual([
      0, 5, 7,
    ]);
  });

  it('token di kolom yang sama (inline) tidak bertumpuk', () => {
    expect(chordLineToString([token(0, 'C'), token(0, 'G')])).toBe('C G');
  });

  it('chordLineToString tidak menghasilkan spasi di akhir baris', () => {
    expect(chordLineToString([token(3, 'C'), token(9, 'G')])).toBe('   C     G');
  });
});
