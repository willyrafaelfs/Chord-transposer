// Tabel bentuk chord gitar + lookup per pitch class. Fungsi murni.
// Sumber data: docs/04-DATA-VOICING.md. Jangan menambah/mengubah bentuk tanpa test validasi nada lulus.
import { parseChord } from './chord';
import { parseFrets } from './fretboard';
import type { Fret } from './fretboard';
import { toPitchClass } from './notes';
import type { PitchClass } from './notes';

export type { Fret } from './fretboard';

export interface Voicing {
  /** 6 elemen, senar E rendah → e tinggi. */
  frets: Fret[];
  /** 1 mudah, 2 sedang, 3 barre penuh/sulit. */
  level: 1 | 2 | 3;
  kind: 'full' | 'mini';
}

export interface VoicingEntry {
  /** Nama seperti di dokumen, mis. "C#m", "G/B". */
  name: string;
  root: PitchClass;
  quality: string;
  bass?: PitchClass;
  voicing: Voicing;
}

type RawEntry = readonly [name: string, shape: string, level: Voicing['level'], kind: Voicing['kind']];

// Urutan & isi persis seperti tabel di 04-DATA-VOICING.md.
const RAW_VOICINGS: readonly RawEntry[] = [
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

function toEntry([name, shape, level, kind]: RawEntry): VoicingEntry {
  const chord = parseChord(name);
  if (!chord) throw new Error(`Nama chord tidak valid di tabel voicing: ${name}`);
  const entry: VoicingEntry = { name, root: chord.root, quality: chord.quality, voicing: { frets: parseFrets(shape), level, kind } };
  if (chord.bass !== undefined) entry.bass = chord.bass;
  return entry;
}

export const VOICINGS: readonly VoicingEntry[] = RAW_VOICINGS.map(toEntry);

/** Ejaan kualitas setara → ejaan tabel (seluruh teks kualitas, bukan potongan). */
const QUALITY_ALIASES: Readonly<Record<string, string>> = {
  M7: 'maj7',
  'Δ7': 'maj7',
  'Δ': 'maj7',
  '^7': 'maj7',
  min: 'm',
  '-': 'm',
  min7: 'm7',
  '-7': 'm7',
  'ø': 'm7b5',
  'ø7': 'm7b5',
  '°': 'dim',
  sus: 'sus4',
};

/** Ejaan kualitas yang dipakai untuk mencari bentuk (`CM7` dicari sebagai `maj7`). */
export function lookupQuality(quality: string): string {
  return QUALITY_ALIASES[quality] ?? quality;
}

// ---------- Generator barre & power chord (04-DATA-VOICING.md, "Generator otomatis") ----------

/** Jarak fret tiap senar dari fret barre `n`; `null` = senar tidak dibunyikan. */
type ShapeOffsets = readonly (number | null)[];

interface BarreShapes {
  /** Bentuk E: root di senar 6, n = (root − 4) mod 12. */
  e?: ShapeOffsets;
  /** Bentuk A: root di senar 5, n = (root − 9) mod 12. */
  a?: ShapeOffsets;
}

const BARRE_SHAPES: Readonly<Record<string, BarreShapes>> = {
  '': { e: [0, 2, 2, 1, 0, 0], a: [null, 0, 2, 2, 2, 0] },
  m: { e: [0, 2, 2, 0, 0, 0], a: [null, 0, 2, 2, 1, 0] },
  '7': { e: [0, 2, 0, 1, 0, 0], a: [null, 0, 2, 0, 2, 0] },
  m7: { e: [0, 2, 0, 0, 0, 0], a: [null, 0, 2, 0, 1, 0] },
  maj7: { a: [null, 0, 2, 1, 2, 0] },
};

/** Kualitas yang didukung generator barre (kualitas lain tidak punya bentuk full otomatis). */
export const BARRE_QUALITIES: readonly string[] = ['', 'm', '7', 'm7', 'maj7'];

function place(offsets: ShapeOffsets, n: number): Fret[] {
  return offsets.map((offset) => (offset === null ? null : n + offset));
}

/**
 * Bentuk barre otomatis (level 3, full) dengan fret barre terendah 1–11.
 * `n = 0` dilewati (itu open chord). `null` kalau kualitas tidak didukung atau tidak ada bentuk.
 */
export function generateBarre(root: PitchClass, quality: string): Voicing | null {
  const shapes = BARRE_SHAPES[lookupQuality(quality)];
  if (!shapes) return null;
  const candidates: { n: number; offsets: ShapeOffsets }[] = [];
  if (shapes.e) candidates.push({ n: toPitchClass(root - 4), offsets: shapes.e });
  if (shapes.a) candidates.push({ n: toPitchClass(root - 9), offsets: shapes.a });
  const best = candidates.filter((c) => c.n >= 1).sort((x, y) => x.n - y.n)[0];
  return best ? { frets: place(best.offsets, best.n), level: 3, kind: 'full' } : null;
}

/** Power chord `root + "5"` (level 1, full); dipilih yang fret-nya lebih rendah. */
export function powerChord(root: PitchClass): Voicing {
  const n6 = toPitchClass(root - 4);
  const n5 = toPitchClass(root - 9);
  const frets = n6 <= n5 ? place([0, 2, 2, null, null, null], n6) : place([null, 0, 2, 2, null, null], n5);
  return { frets, level: 1, kind: 'full' };
}

// ---------- Lookup ----------

function copy(voicing: Voicing): Voicing {
  return { ...voicing, frets: [...voicing.frets] };
}

/**
 * Semua bentuk untuk root + kualitas + bass (berdasarkan pitch class, bukan ejaan),
 * urut sesuai tabel. Kalau tabel tidak punya bentuk `full` untuk chord tanpa bass,
 * hasil generator (barre, atau power chord untuk kualitas `5`) ditambahkan di belakang.
 */
export function voicingsFor(root: PitchClass, quality: string, bass?: PitchClass): Voicing[] {
  const q = lookupQuality(quality);
  const found = VOICINGS.filter((e) => e.root === root && e.quality === q && e.bass === bass).map((e) =>
    copy(e.voicing),
  );
  if (bass === undefined && !found.some((v) => v.kind === 'full')) {
    const generated = q === '5' ? powerChord(root) : generateBarre(root, q);
    if (generated) found.push(generated);
  }
  return found;
}

/** Bentuk untuk teks chord, mis. "A/C#". Teks yang bukan chord → kosong. */
export function voicingsForChord(text: string): Voicing[] {
  const chord = parseChord(text);
  return chord ? voicingsFor(chord.root, chord.quality, chord.bass) : [];
}

// ---------- Substitusi warna (04-DATA-VOICING.md, "COLOR_SUBS", dipakai di step 4) ----------

export interface ColorSub {
  /** Chord root + coreQuality, mis. "F". */
  name: string;
  /** Pengganti, mis. "Fmaj7". */
  substitute: string;
  root: PitchClass;
  coreQuality: string;
  /** Kualitas pengganti, mis. "maj7". */
  quality: string;
}

const RAW_COLOR_SUBS: readonly (readonly [name: string, substitute: string])[] = [
  ['F', 'Fmaj7'],
  ['Bm', 'Bm7'],
  ['C#m', 'C#m7'],
  ['F#m', 'F#m7'],
];

function toColorSub([name, substitute]: readonly [string, string]): ColorSub {
  const from = parseChord(name);
  const to = parseChord(substitute);
  if (!from || !to || from.root !== to.root) throw new Error(`COLOR_SUBS tidak valid: ${name} → ${substitute}`);
  return { name, substitute, root: from.root, coreQuality: from.quality, quality: to.quality };
}

export const COLOR_SUBS: readonly ColorSub[] = RAW_COLOR_SUBS.map(toColorSub);

/** Kualitas pengganti untuk root + coreQuality (dicocokkan per pitch class), urut tabel. */
export function colorSubstitutes(root: PitchClass, coreQuality: string): string[] {
  return COLOR_SUBS.filter((s) => s.root === root && s.coreQuality === coreQuality).map((s) => s.quality);
}
