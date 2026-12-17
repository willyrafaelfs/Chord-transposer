import { describe, expect, it } from 'vitest';
import { classifyToken, collectChords, detectFormat, parseSong, splitTokenParens } from '../src/core/parser';
import type { ParsedLine } from '../src/core/parser';

function firstLine(text: string): ParsedLine {
  return parseSong(text).lines[0];
}

describe('deteksi baris — kasus E (06-TEST-CASES.md)', () => {
  it.each([
    ['C       G/B       Am', 'chords'],
    ['Intro: C  G  Am  F', 'chords'],
    ['| C . . . | G . . . |', 'chords'],
    ['(C  G)  x2', 'chords'],
    ['C G Am F N.C.', 'chords'],
    ['Bb  Eb/G  Fsus4', 'chords'],
    ['A', 'chords'],
    ['Reff:', 'lyric'],
    ['Verse 1', 'lyric'],
    ['Aku cinta pada-Mu', 'lyric'],
    ['Am I wrong', 'lyric'],
    ['Dia baik', 'lyric'],
    ['E  Bad', 'lyric'],
    ['', 'blank'],
  ])('"%s" → %s', (line, kind) => {
    expect(firstLine(line).kind).toBe(kind);
  });
});

describe('deteksi format — kasus E', () => {
  it.each([
    ['[C]Tuhan [G/B]baik', 'inline'],
    ['C   G\nTuhan baik', 'above'],
    ['[Reff]\nC  G', 'above'],
  ])('%j → %s', (text, format) => {
    expect(detectFormat(text)).toBe(format);
    expect(parseSong(text).format).toBe(format);
  });

  it('kurung dengan isi bukan chord tidak membuat format inline', () => {
    expect(detectFormat('[Bad]\n[Am I]')).toBe('above');
  });
});

describe('classifyToken', () => {
  it.each(['C', 'G/B', 'F#m7', 'Bbmaj7', '(C', 'G)', '(Am)', 'E7(#9)'])('%s → chord', (t) => {
    expect(classifyToken(t)).toBe('chord');
  });

  it.each(['|', '||', '/', '-', '--', '.', '..', '...', 'x2', '2x', 'X3', 'N.C.', 'NC', '%'])(
    '%s → symbol',
    (t) => {
      expect(classifyToken(t)).toBe('symbol');
    },
  );

  it.each([
    'Intro:', 'Reff:', 'Chorus', 'Int.', 'intro', 'INT', 'interlude', 'Outro', 'reff.', 'Ref', 'verse',
    'Bait', 'Bridge', 'Pre-Chorus', 'prechorus', 'Coda', 'Ending', 'Musik', 'Solo', 'Verse2', 'Reff2',
    '1:', 'Apa:', '(Reff)', '(Reff:)',
  ])('%s → label', (t) => {
    expect(classifyToken(t)).toBe('label');
  });

  it.each(['Aku', 'cinta', '1', 'Bad', 'H', 'Intros'])('%s → other', (t) => {
    expect(classifyToken(t)).toBe('other');
  });
});

describe('splitTokenParens', () => {
  it.each([
    ['C', '', 'C', ''],
    ['(C', '(', 'C', ''],
    ['G)', '', 'G', ')'],
    ['(Am)', '(', 'Am', ')'],
    ['E7(#9)', '', 'E7(#9)', ''],
    ['(E7(#9))', '(', 'E7(#9)', ')'],
  ])('%s → %j %j %j', (text, open, core, close) => {
    expect(splitTokenParens(text)).toEqual({ open, core, close });
  });
});

describe('parseSong — format above', () => {
  it('mencatat kolom awal tiap token; label & simbol punya chord null', () => {
    expect(firstLine('Intro: C  G/B   x2')).toEqual({
      kind: 'chords',
      tokens: [
        { col: 0, text: 'Intro:', chord: null },
        { col: 7, text: 'C', chord: { root: 0, rootText: 'C', quality: '' } },
        { col: 10, text: 'G/B', chord: { root: 7, rootText: 'G', quality: '', bass: 11, bassText: 'B' } },
        { col: 16, text: 'x2', chord: null },
      ],
    });
  });

  it('token berkurung menyimpan teks utuh, chord dibaca dari isinya', () => {
    const line = firstLine('(C  G)');
    expect(line.kind).toBe('chords');
    if (line.kind !== 'chords') return;
    expect(line.tokens.map((t) => t.text)).toEqual(['(C', 'G)']);
    expect(line.tokens.map((t) => t.chord?.root)).toEqual([0, 7]);
  });

  it('kualitas berkurung tidak terpotong', () => {
    const line = firstLine('E7(#9)');
    expect(line.kind === 'chords' && line.tokens[0].chord?.quality).toBe('7(#9)');
  });

  it('angka yang berdiri sendiri setelah label termasuk label', () => {
    expect(firstLine('Verse 1 C G').kind).toBe('chords');
    expect(firstLine('Bait 2:  Am  F').kind).toBe('chords');
  });

  it('baris lirik disimpan apa adanya', () => {
    expect(firstLine('  Aku cinta pada-Mu  ')).toEqual({ kind: 'lyric', text: '  Aku cinta pada-Mu  ' });
  });

  it('baris berisi spasi saja → blank', () => {
    expect(firstLine('   ')).toEqual({ kind: 'blank' });
  });

  it('memecah baris dengan \\n maupun \\r\\n', () => {
    const { lines } = parseSong('C  G\r\nTuhan baik\r\n\r\nAm');
    expect(lines.map((l) => l.kind)).toEqual(['chords', 'lyric', 'blank', 'chords']);
    expect(lines[1]).toEqual({ kind: 'lyric', text: 'Tuhan baik' });
  });

  it('[Reff] di format above adalah lirik', () => {
    expect(parseSong('[Reff]\nC  G').lines.map((l) => l.kind)).toEqual(['lyric', 'chords']);
  });
});

describe('parseSong — format inline', () => {
  it('mengubah satu baris inline menjadi baris chord + baris lirik', () => {
    expect(parseSong('[C]Tuhan [G/B]baik')).toEqual({
      format: 'inline',
      lines: [
        {
          kind: 'chords',
          tokens: [
            { col: 0, text: 'C', chord: { root: 0, rootText: 'C', quality: '' } },
            { col: 6, text: 'G/B', chord: { root: 7, rootText: 'G', quality: '', bass: 11, bassText: 'B' } },
          ],
        },
        { kind: 'lyric', text: 'Tuhan baik' },
      ],
    });
  });

  it('kolom chord = posisi karakter di lirik setelah kurung dibuang', () => {
    const { lines } = parseSong('Ku[Am]cinta Kau [F]Tuhan');
    expect(lines[0].kind === 'chords' && lines[0].tokens.map((t) => [t.col, t.text])).toEqual([
      [2, 'Am'],
      [12, 'F'],
    ]);
    expect(lines[1]).toEqual({ kind: 'lyric', text: 'Kucinta Kau Tuhan' });
  });

  it('kurung yang isinya bukan chord tetap menjadi bagian lirik', () => {
    const { lines } = parseSong('[Reff]\n[C]Tuhan');
    expect(lines[0]).toEqual({ kind: 'lyric', text: '[Reff]' });
    expect(lines[1].kind).toBe('chords');
    expect(lines[2]).toEqual({ kind: 'lyric', text: 'Tuhan' });
  });

  it('baris tanpa chord inline tidak diubah (lirik/blank)', () => {
    const { lines } = parseSong('[C]Tuhan\n\nC  G  Am\nAku');
    expect(lines.slice(2)).toEqual([
      { kind: 'blank' },
      { kind: 'lyric', text: 'C  G  Am' },
      { kind: 'lyric', text: 'Aku' },
    ]);
  });

  it('baris yang hanya berisi chord tidak menghasilkan baris lirik kosong', () => {
    const { lines } = parseSong('[C] [G] [Am]');
    expect(lines).toHaveLength(1);
    expect(lines[0].kind === 'chords' && lines[0].tokens.map((t) => t.col)).toEqual([0, 1, 2]);
  });
});

describe('collectChords', () => {
  it('chord unik urut kemunculan, tanpa kurung, label & simbol tidak ikut', () => {
    const { lines } = parseSong('Intro: (C  G/B)  x2\nC  Am\nAku\n| Am . . . |');
    expect(collectChords(lines)).toEqual(['C', 'G/B', 'Am']);
  });

  it('lagu tanpa chord → kosong', () => {
    expect(collectChords(parseSong('Aku\n\nDia').lines)).toEqual([]);
  });

  it('format inline', () => {
    expect(collectChords(parseSong('[C]Tuhan [G/B]baik [C]sekali').lines)).toEqual(['C', 'G/B']);
  });
});
