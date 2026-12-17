import { describe, expect, it } from 'vitest';
import { formatFrets } from '../src/core/fretboard';
import { parseSong } from '../src/core/parser';
import type { ParsedLine } from '../src/core/parser';
import { isEasyLevel, isSafeSubstitute, playedLevel, simplifyChord, simplifySong } from '../src/core/simplifier';
import type { PlayedChord } from '../src/core/simplifier';
import { chordLineToString } from '../src/core/transposer';
import type { EasyLevel } from '../src/core/simplifier';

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

function play(chord: string, level: EasyLevel): [string, string | null, number] {
  const result = simplifyChord(chord, level);
  return [result.played, result.voicing ? formatFrets(result.voicing.frets) : null, result.step];
}

describe('simplifyChord — kasus G (06-TEST-CASES.md)', () => {
  it.each<[string, EasyLevel, string, string, number]>([
    ['A/C#', 'original', 'A/C#', 'x4222x', 0],
    ['A/C#', 'simple', 'A', 'x02220', 1],
    ['D/F#', 'simple', 'D', 'xx0232', 1],
    ['G', 'simple', 'G', '320003', 0],
    ['Bm', 'original', 'Bm', 'x24432', 0],
    ['Bm', 'simple', 'Bm', 'xx4432', 3],
    ['Bm', 'easiest', 'Bm7', 'x20202', 4],
    ['F', 'simple', 'F', 'xx3211', 3],
    ['F', 'easiest', 'Fmaj7', 'xx3210', 4],
    ['Bb', 'simple', 'Bb', 'xx3331', 3],
    ['Bb', 'easiest', 'Bb5', 'x133xx', 5],
    ['Bb/D', 'simple', 'Bb', 'xx3331', 3],
    ['C#m', 'simple', 'C#m', 'xx2120', 3],
    ['Db', 'simple', 'Db', 'xx3121', 3],
    ['C#', 'simple', 'C#', 'xx3121', 3],
    ['F#m7', 'simple', 'F#m7', '2x222x', 0],
    ['Bm7b5', 'simple', 'Bm7b5', 'x2323x', 0],
    ['Gmaj7', 'easiest', 'Gmaj7', '320002', 0],
    ['Esus4', 'easiest', 'Esus4', '022200', 0],
  ])('%s (%s) → %s %s step %i', (chord, level, played, shape, step) => {
    expect(play(chord, level)).toEqual([played, shape, step]);
  });
});

describe('simplifyChord — kasus lain', () => {
  it('original tidak pernah mengubah nama chord', () => {
    for (const chord of ['A/C#', 'Bm', 'F', 'Bb/D', 'F#m7', 'Csus2', 'Caug']) {
      expect(simplifyChord(chord, 'original').played).toBe(chord);
    }
  });

  it('tanpa kandidat sama sekali → dimainkan apa adanya, voicing null (level 3)', () => {
    for (const level of ['original', 'simple', 'easiest'] as const) {
      expect(play('Csus2', level)).toEqual(['Csus2', null, 0]);
      expect(play('Caug', level)).toEqual(['Caug', null, 0]);
    }
    expect(playedLevel(simplifyChord('Caug', 'easiest'))).toBe(3);
  });

  it('chord sus tidak pernah diganti power chord', () => {
    expect(play('Bsus4', 'easiest')).toEqual(['Bsus4', null, 0]);
    expect(play('F#sus4', 'easiest')).toEqual(['F#sus4', null, 0]);
  });

  it('substitusi warna hanya untuk triad polos (F7 tidak jadi Fmaj7)', () => {
    expect(play('F7', 'simple')).toEqual(['F', 'xx3211', 3]);
    expect(play('F7', 'easiest')).toEqual(['F5', '133xxx', 5]);
    expect(play('F/A', 'easiest')).toEqual(['Fmaj7', 'xx3210', 4]);
    expect(play('C#m7', 'easiest')).toEqual(['C#5', 'x466xx', 5]);
    expect(play('F#m7', 'easiest')).toEqual(['F#5', '244xxx', 5]);
  });

  it('dim/aug tidak pernah jadi power chord', () => {
    expect(play('Bdim', 'easiest')).toEqual(['Bdim', 'x2343x', 0]);
  });

  it('nama dimainkan memakai ejaan root chord masukan', () => {
    expect(play('Gb', 'simple')).toEqual(['Gb', 'xx4322', 3]);
    expect(play('Db/F', 'simple')).toEqual(['Db', 'xx3121', 3]);
    expect(play('Gbm', 'easiest')).toEqual(['Gb5', '244xxx', 5]); // Gbm7 (2x222x) level 2, Gb5 level 1
    expect(play('Gbm', 'simple')).toEqual(['Gbm', 'xx4222', 3]);
  });

  it('ejaan kualitas setara memakai bentuk tabel, nama tetap seperti ditulis', () => {
    expect(play('CM7', 'simple')).toEqual(['CM7', 'x32000', 0]);
    expect(play('Amin', 'simple')).toEqual(['Amin', 'x02210', 0]);
    expect(play('Bmin', 'easiest')).toEqual(['Bm7', 'x20202', 4]); // Bmin = Bm: triad polos
  });

  it('chord 5 memakai power chord', () => {
    expect(play('D5', 'original')).toEqual(['D5', 'x577xx', 0]);
  });

  it('teks bukan chord dikembalikan apa adanya', () => {
    expect(simplifyChord('Aku', 'easiest')).toEqual({ original: 'Aku', played: 'Aku', voicing: null, step: 0 });
  });

  it('semua hasil lolos aturan pengaman', () => {
    const chords = ['C', 'Db', 'D/F#', 'Ebm', 'E7', 'F', 'F#m7', 'G/B', 'Abmaj7', 'Am', 'Bb/D', 'Bm7b5', 'Csus4', 'C#m7'];
    for (const chord of chords) {
      for (const level of ['original', 'simple', 'easiest'] as const) {
        const result = simplifyChord(chord, level);
        if (result.played !== chord) expect(isSafeSubstitute(chord, result.played), `${chord} → ${result.played}`).toBe(true);
      }
    }
  });

  it('playedLevel = level voicing yang dimainkan', () => {
    expect(playedLevel(simplifyChord('Bm', 'original'))).toBe(3);
    expect(playedLevel(simplifyChord('Bm', 'simple'))).toBe(2);
    expect(playedLevel(simplifyChord('Bm', 'easiest'))).toBe(1);
  });
});

function lineTexts(lines: readonly ParsedLine[]): string[] {
  return lines.map((l) => (l.kind === 'chords' ? chordLineToString(l.tokens) : l.kind === 'lyric' ? l.text : ''));
}

describe('simplifySong', () => {
  it('chord diganti, kolom dirapikan lagi (§6), lirik tidak berubah', () => {
    const { lines } = simplifySong(parseSong('A/C#   Bm\nKasih setia').lines, 'simple');
    expect(lineTexts(lines)).toEqual(['A      Bm', 'Kasih setia']);
  });

  it('pengganti yang lebih panjang mendorong token berikutnya', () => {
    expect(lineTexts(simplifySong(parseSong('Bm C').lines, 'easiest').lines)).toEqual(['Bm7 C']);
  });

  it('kurung, label, dan simbol dipertahankan', () => {
    const { lines } = simplifySong(parseSong('Intro: (Bb  F)  x2').lines, 'easiest');
    expect(lineTexts(lines)).toEqual(['Intro: (Bb5 Fmaj7) x2']);
  });

  it('token yang berubah menyimpan chord aslinya di field original', () => {
    const [line] = simplifySong(parseSong('A/C#  G  (Bm)').lines, 'simple').lines;
    expect(line.kind === 'chords' && line.tokens.map((t) => [t.text, t.original])).toEqual([
      ['A', 'A/C#'],
      ['G', undefined],
      ['(Bm)', undefined],
    ]);
    expect(line.kind === 'chords' && line.tokens[0].chord).toEqual({ root: 9, rootText: 'A', quality: '' });
  });

  it('level original tidak mengubah teks apa pun', () => {
    const text = 'Intro: C  G/B  Am  F   x2\nC              G/B\nPagi ini kubuka jendela';
    const { lines } = simplifySong(parseSong(text).lines, 'original');
    expect(lineTexts(lines)).toEqual(text.split('\n'));
    expect(lines.every((l) => l.kind !== 'chords' || l.tokens.every((t) => t.original === undefined))).toBe(true);
  });

  it('peta played berisi tiap chord unik (teks tanpa kurung)', () => {
    const { played } = simplifySong(parseSong('(A/C#  Bm)\nA/C#  F').lines, 'simple');
    expect([...played.keys()]).toEqual(['A/C#', 'Bm', 'F']);
    expect(played.get('A/C#')?.played).toBe('A');
    expect(played.get('F')?.played).toBe('F');
  });

  it('cache per teks chord + level dipakai ulang (boleh dioper dari luar)', () => {
    const cache = new Map<string, PlayedChord>();
    const fake: PlayedChord = { original: 'C', played: 'C', voicing: null, step: 0 };
    cache.set('simple|C', fake);
    const { played } = simplifySong(parseSong('C  G').lines, 'simple', cache);
    expect(played.get('C')).toBe(fake);
    expect(cache.has('simple|G')).toBe(true);
    expect(cache.has('easiest|G')).toBe(false);
  });

  it('tidak mengubah input', () => {
    const lines = parseSong('A/C#  Bm').lines;
    const copy = structuredClone(lines);
    simplifySong(lines, 'easiest');
    expect(lines).toEqual(copy);
  });
});

describe('isEasyLevel', () => {
  it('hanya tiga level yang sah', () => {
    expect(['original', 'simple', 'easiest', 'mudah', ''].map(isEasyLevel)).toEqual([true, true, true, false, false]);
  });
});
