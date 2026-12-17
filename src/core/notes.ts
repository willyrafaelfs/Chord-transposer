// Nama nada, pitch class, tabel SHARP dan FLAT. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §1.

export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type Accidental = 'sharp' | 'flat';

export const SHARP: readonly string[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT: readonly string[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const LETTER_PC: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const NOTE_RE = /^([A-G])([#b]*)$/;

/** Bilangan bulat apa pun → pitch class 0–11 (mod 12, selalu positif). */
export function toPitchClass(n: number): PitchClass {
  return (((n % 12) + 12) % 12) as PitchClass;
}

/** Nama nada (`C`, `F#`, `Bb`, `E#`, ...) → pitch class. `null` kalau bukan nama nada. */
export function noteToPc(note: string): PitchClass | null {
  const match = NOTE_RE.exec(note);
  if (!match) return null;
  const [, letter, accidentals] = match;
  let value = LETTER_PC[letter];
  for (const sign of accidentals) {
    value += sign === '#' ? 1 : -1;
  }
  return toPitchClass(value);
}

/** Pitch class → nama nada dari tabel SHARP atau FLAT. */
export function pcToName(pc: PitchClass, accidental: Accidental): string {
  return (accidental === 'flat' ? FLAT : SHARP)[pc];
}
