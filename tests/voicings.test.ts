import { describe, expect, it } from 'vitest';
import { parseChord } from '../src/core/chord';
import { formatFrets, lowestPitchClass, soundedPitchClasses } from '../src/core/fretboard';
import type { Fret } from '../src/core/fretboard';
import { toPitchClass } from '../src/core/notes';
import type { PitchClass } from '../src/core/notes';
import { VOICINGS, lookupQuality, voicingsFor, voicingsForChord } from '../src/core/voicings';

// ---------- Validasi nada (docs/04-DATA-VOICING.md, "Test validasi nada") ----------

/** Nada chord per kualitas (interval dari root). */
const INTERVALS: Record<string, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 2, 4, 7],
  dim: [0, 3, 6],
  m7b5: [0, 3, 6, 10],
  '5': [0, 7],
};

/** Nada yang wajib ada selain root: terts, nada sus, atau kwint untuk power chord. */
const CHARACTER_INTERVAL: Record<string, number> = {
  '': 4, m: 3, '7': 4, m7: 3, maj7: 4, sus2: 2, sus4: 5, add9: 4, dim: 3, m7b5: 3, '5': 7,
};

/** Kembalikan daftar kesalahan (kosong = lolos). */
function validate(root: PitchClass, quality: string, bass: PitchClass | undefined, frets: readonly Fret[]): string[] {
  const errors: string[] = [];
  const intervals = INTERVALS[quality];
  if (!intervals) return [`kualitas "${quality}" tidak punya tabel interval`];
  if (frets.length !== 6) errors.push(`harus 6 senar, ada ${frets.length}`);

  const chordTones = new Set(intervals.map((i) => toPitchClass(root + i)));
  const notes = soundedPitchClasses(frets);
  if (notes.length === 0) errors.push('tidak ada senar yang dibunyikan');

  // 1. Semua nada termasuk nada chord atau nada bass.
  for (const note of notes) {
    if (!chordTones.has(note) && note !== bass) errors.push(`nada ${note} bukan nada chord`);
  }
  // 2. Root dan terts (atau nada sus / kwint untuk power chord) ada.
  if (!notes.includes(root)) errors.push('root tidak dibunyikan');
  const character = toPitchClass(root + CHARACTER_INTERVAL[quality]);
  if (!notes.includes(character)) errors.push(`nada karakter ${character} tidak dibunyikan`);
  // 3. Slash chord: nada terendah = bass.
  if (bass !== undefined && lowestPitchClass(frets) !== bass) errors.push('nada terendah bukan bass');
  return errors;
}

// ---------- Tabel dari dokumen (pengaman: bentuk tidak boleh ditambah/diubah) ----------

const DOC_TABLE: ReadonlyArray<readonly [string, string, 1 | 2 | 3, 'full' | 'mini']> = [
  // Mayor
  ['C', 'x32010', 1, 'full'],
  ['Db', 'xx3121', 2, 'mini'],
  ['D', 'xx0232', 1, 'full'],
  ['Eb', 'xx1343', 2, 'mini'],
  ['E', '022100', 1, 'full'],
  ['F', '133211', 3, 'full'],
  ['F', 'xx3211', 2, 'mini'],
  ['F#', '244322', 3, 'full'],
  ['F#', 'xx4322', 2, 'mini'],
  ['G', '320003', 1, 'full'],
  ['Ab', '466544', 3, 'full'],
  ['Ab', 'xx1114', 2, 'mini'],
  ['A', 'x02220', 1, 'full'],
  ['Bb', 'x13331', 3, 'full'],
  ['Bb', 'xx3331', 2, 'mini'],
  ['B', 'x24442', 3, 'full'],
  ['B', 'xx4442', 2, 'mini'],
  // Minor
  ['Cm', 'x35543', 3, 'full'],
  ['Cm', 'xx5543', 2, 'mini'],
  ['C#m', 'x46654', 3, 'full'],
  ['C#m', 'xx2120', 2, 'mini'],
  ['Dm', 'xx0231', 1, 'full'],
  ['D#m', 'xx1342', 2, 'mini'],
  ['Em', '022000', 1, 'full'],
  ['Fm', '133111', 3, 'full'],
  ['Fm', 'xx3111', 2, 'mini'],
  ['F#m', '244222', 3, 'full'],
  ['F#m', 'xx4222', 2, 'mini'],
  ['Gm', '355333', 3, 'full'],
  ['Gm', 'xx5333', 2, 'mini'],
  ['G#m', '466444', 3, 'full'],
  ['G#m', 'xx6444', 2, 'mini'],
  ['Am', 'x02210', 1, 'full'],
  ['Bbm', 'x13321', 3, 'full'],
  ['Bbm', 'xx3321', 2, 'mini'],
  ['Bm', 'x24432', 3, 'full'],
  ['Bm', 'xx4432', 2, 'mini'],
  // Septim, minor septim, mayor septim
  ['C7', 'x32310', 1, 'full'],
  ['D7', 'xx0212', 1, 'full'],
  ['E7', '020100', 1, 'full'],
  ['G7', '320001', 1, 'full'],
  ['A7', 'x02020', 1, 'full'],
  ['B7', 'x21202', 1, 'full'],
  ['Am7', 'x02010', 1, 'full'],
  ['Em7', '022030', 1, 'full'],
  ['Dm7', 'xx0211', 1, 'full'],
  ['Bm7', 'x20202', 1, 'full'],
  ['F#m7', '2x222x', 2, 'full'],
  ['C#m7', 'x42100', 2, 'full'],
  ['Cmaj7', 'x32000', 1, 'full'],
  ['Dmaj7', 'xx0222', 1, 'full'],
  ['Emaj7', '021100', 1, 'full'],
  ['Fmaj7', 'xx3210', 1, 'full'],
  ['Gmaj7', '320002', 1, 'full'],
  ['Amaj7', 'x02120', 1, 'full'],
  // Sus, add, dim
  ['Csus4', 'x33011', 1, 'full'],
  ['Dsus2', 'xx0230', 1, 'full'],
  ['Dsus4', 'xx0233', 1, 'full'],
  ['Esus4', '022200', 1, 'full'],
  ['Gsus4', '330013', 1, 'full'],
  ['Asus2', 'x02200', 1, 'full'],
  ['Asus4', 'x02230', 1, 'full'],
  ['Cadd9', 'x32030', 1, 'full'],
  ['Bdim', 'x2343x', 2, 'full'],
  ['Bm7b5', 'x2323x', 2, 'full'],
  // Slash chord
  ['G/B', 'x20003', 1, 'full'],
  ['C/E', '032010', 1, 'full'],
  ['C/G', '332010', 1, 'full'],
  ['D/A', 'x00232', 1, 'full'],
  ['Am/G', '302210', 1, 'full'],
  ['D/F#', '2x0232', 2, 'full'],
  ['A/C#', 'x4222x', 2, 'full'],
  ['E/G#', '4x2100', 2, 'full'],
  ['F/A', 'x03211', 2, 'full'],
  ['F/C', 'x33211', 3, 'full'],
];

describe('tabel VOICINGS', () => {
  it('sama persis dengan tabel di 04-DATA-VOICING.md (75 bentuk)', () => {
    const table = VOICINGS.map((e) => [e.name, formatFrets(e.voicing.frets), e.voicing.level, e.voicing.kind]);
    expect(table).toEqual(DOC_TABLE);
    expect(VOICINGS).toHaveLength(75);
  });

  it('root/kualitas/bass tiap entri sesuai namanya', () => {
    for (const entry of VOICINGS) {
      const chord = parseChord(entry.name);
      expect(chord, entry.name).not.toBeNull();
      expect([entry.root, entry.quality, entry.bass]).toEqual([chord?.root, chord?.quality, chord?.bass]);
    }
  });

  it.each(VOICINGS.map((e) => [e.name, formatFrets(e.voicing.frets), e] as const))(
    'validasi nada %s (%s)',
    (_name, _shape, entry) => {
      expect(validate(entry.root, entry.quality, entry.bass, entry.voicing.frets)).toEqual([]);
    },
  );
});

describe('validator menolak bentuk yang salah', () => {
  it.each([
    ['C dengan nada asing (C#)', 0, '', undefined, 'x42010'],
    ['Am tanpa terts', 9, 'm', undefined, 'x022xx'],
    ['G/B dengan bass salah', 7, '', 11, '320003'],
    ['tanpa root', 0, '', undefined, 'xx20x0'],
  ] as const)('%s', (_label, root, quality, bass, shape) => {
    const frets = [...shape].map((c) => (c === 'x' ? null : Number(c)));
    expect(validate(root, quality, bass, frets)).not.toEqual([]);
  });
});

// ---------- Lookup ----------

const shapes = (voicings: ReturnType<typeof voicingsFor>): string[] => voicings.map((v) => formatFrets(v.frets));

describe('lookupQuality — penyamaan ejaan setara', () => {
  it.each([
    ['M7', 'maj7'], ['Δ7', 'maj7'], ['Δ', 'maj7'], ['^7', 'maj7'],
    ['min', 'm'], ['-', 'm'], ['min7', 'm7'], ['-7', 'm7'],
    ['ø', 'm7b5'], ['ø7', 'm7b5'], ['°', 'dim'], ['sus', 'sus4'],
    ['', ''], ['m7', 'm7'], ['M7b9', 'M7b9'], ['°7', '°7'], ['7sus', '7sus'],
  ])('"%s" → "%s"', (quality, expected) => {
    expect(lookupQuality(quality)).toBe(expected);
  });
});

describe('voicingsFor — per pitch class, bukan ejaan', () => {
  it('C# dan Db memakai data yang sama', () => {
    expect(voicingsForChord('C#')).toEqual(voicingsForChord('Db'));
    expect(voicingsForChord('C#m')).toEqual(voicingsForChord('Dbm'));
    expect(shapes(voicingsForChord('A#m'))).toEqual(['x13321', 'xx3321']);
  });

  it('urutan sesuai tabel (full lalu mini)', () => {
    expect(voicingsFor(11, 'm')).toEqual([
      { frets: [null, 2, 4, 4, 3, 2], level: 3, kind: 'full' },
      { frets: [null, null, 4, 4, 3, 2], level: 2, kind: 'mini' },
    ]);
  });

  it('slash chord dicari berdasarkan pitch class bass', () => {
    expect(shapes(voicingsForChord('G/B'))).toEqual(['x20003']);
    expect(shapes(voicingsForChord('A/C#'))).toEqual(['x4222x']);
    expect(shapes(voicingsForChord('A/Db'))).toEqual(['x4222x']);
    expect(voicingsForChord('C/B')).toEqual([]); // tidak di tabel, generator tidak mendukung slash
    expect(shapes(voicingsForChord('G'))).toEqual(['320003']); // tanpa bass ≠ G/B
  });

  it('ejaan kualitas setara memakai bentuk yang sama', () => {
    expect(voicingsForChord('CM7')).toEqual(voicingsForChord('Cmaj7'));
    expect(voicingsForChord('CΔ7')).toEqual(voicingsForChord('Cmaj7'));
    expect(voicingsForChord('Amin')).toEqual(voicingsForChord('Am'));
    expect(voicingsForChord('Bø')).toEqual(voicingsForChord('Bm7b5'));
    expect(voicingsForChord('B°')).toEqual(voicingsForChord('Bdim'));
    expect(voicingsForChord('Dsus')).toEqual(voicingsForChord('Dsus4'));
  });

  it('kualitas tanpa bentuk di tabel dan tanpa generator → kosong', () => {
    expect(voicingsForChord('Csus2')).toEqual([]);
    expect(voicingsForChord('C9')).toEqual([]);
    expect(voicingsForChord('Caug')).toEqual([]);
  });

  it('teks bukan chord → kosong', () => {
    expect(voicingsForChord('Aku')).toEqual([]);
  });

  it('hasil adalah salinan (data tabel tidak bisa diubah dari luar)', () => {
    const [first] = voicingsFor(0, '');
    first.frets[1] = 9;
    expect(shapes(voicingsFor(0, ''))).toEqual(['x32010']);
  });
});
