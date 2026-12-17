// Hitung nada dari fret (dipakai test validasi voicing & diagram). Fungsi murni.
// Stem standar, senar 6→1 = E A D G B e (indeks 0 = E rendah). Lihat docs/04-DATA-VOICING.md.
import { toPitchClass } from './notes';
import type { PitchClass } from './notes';

/** Nomor fret, atau `null` = senar tidak dibunyikan (x). */
export type Fret = number | null;

export const STRING_COUNT = 6;
/** Pitch class senar lepas: E A D G B e. */
export const OPEN_STRINGS: readonly PitchClass[] = [4, 9, 2, 7, 11, 4];
/** Tinggi nada senar lepas (nomor MIDI: E2 A2 D3 G3 B3 E4), untuk mencari nada terendah. */
const OPEN_MIDI: readonly number[] = [40, 45, 50, 55, 59, 64];

const SHAPE_RE = /^[x0-9]{6}$/;

/** `"x32010"` → `[null, 3, 2, 0, 1, 0]`. Hanya untuk bentuk 6 karakter (fret 0–9). */
export function parseFrets(shape: string): Fret[] {
  if (!SHAPE_RE.test(shape)) throw new Error(`Bentuk chord tidak valid: "${shape}"`);
  return [...shape].map((c) => (c === 'x' ? null : Number(c)));
}

/** Kebalikan `parseFrets`. Kalau ada fret ≥ 10, tiap senar dipisah spasi: `"x 10 12 12 12 10"`. */
export function formatFrets(frets: readonly Fret[]): string {
  const parts = frets.map((f) => (f === null ? 'x' : String(f)));
  return parts.every((p) => p.length === 1) ? parts.join('') : parts.join(' ');
}

/** Pitch class senar `string` (0 = E rendah) pada fret `fret`. */
export function noteAt(string: number, fret: number): PitchClass {
  return toPitchClass(OPEN_STRINGS[string] + fret);
}

/** Pitch class yang dibunyikan, urut senar rendah → tinggi (senar x dilewati). */
export function soundedPitchClasses(frets: readonly Fret[]): PitchClass[] {
  const notes: PitchClass[] = [];
  frets.forEach((fret, string) => {
    if (fret !== null) notes.push(noteAt(string, fret));
  });
  return notes;
}

/** Pitch class nada terendah yang dibunyikan (berdasarkan tinggi nada sebenarnya). */
export function lowestPitchClass(frets: readonly Fret[]): PitchClass | null {
  let lowest: { midi: number; string: number; fret: number } | null = null;
  frets.forEach((fret, string) => {
    if (fret === null) return;
    const midi = OPEN_MIDI[string] + fret;
    if (!lowest || midi < lowest.midi) lowest = { midi, string, fret };
  });
  if (!lowest) return null;
  const { string, fret } = lowest;
  return noteAt(string, fret);
}
