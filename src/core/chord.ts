// parseChord, isChordToken, formatChord, transposeChord. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §3–4.
import { noteToPc, pcToName, toPitchClass } from './notes';
import type { PitchClass } from './notes';
import type { KeyInfo } from './keys';

export const CHORD_RE = /^([A-G][#b]?)([^/\s]*)(?:\/([A-G][#b]?))?$/;
export const QUALITY_RE = /^(?:maj|min|dim|aug|sus|add|no|omit|m|M|[0-9]|[#b+\-°øΔ()^,])*$/;

export interface Chord {
  root: PitchClass;
  /** Ejaan asli root, mis. "Bb". */
  rootText: string;
  /** Teks apa adanya setelah root, mis. "m7b5", "sus4", "7(#9)". */
  quality: string;
  bass?: PitchClass;
  bassText?: string;
}

/**
 * Baca token sebagai chord. Token adalah chord hanya jika cocok `CHORD_RE`
 * dan bagian kualitasnya cocok `QUALITY_RE`. Selain itu `null`.
 */
export function parseChord(text: string): Chord | null {
  const match = CHORD_RE.exec(text);
  if (!match) return null;
  const [, rootText, quality, bassText] = match;
  if (!QUALITY_RE.test(quality)) return null;

  const root = noteToPc(rootText);
  if (root === null) return null;
  const chord: Chord = { root, rootText, quality };

  if (bassText !== undefined) {
    const bass = noteToPc(bassText);
    if (bass === null) return null;
    chord.bass = bass;
    chord.bassText = bassText;
  }
  return chord;
}

export function isChordToken(text: string): boolean {
  return parseChord(text) !== null;
}

/** Tulis chord kembali sebagai teks memakai ejaan yang tersimpan. */
export function formatChord(chord: Chord): string {
  return chord.rootText + chord.quality + (chord.bassText === undefined ? '' : `/${chord.bassText}`);
}

/**
 * Geser satu chord sebanyak `offset` semitone. Nama root dan bass baru diambil dari tabel
 * FLAT/SHARP sesuai kunci tujuan; kualitas tidak pernah diubah.
 * Offset 0 → teks dikembalikan apa adanya. Teks yang bukan chord juga dikembalikan apa adanya.
 */
export function transposeChord(chordText: string, offset: number, targetKey: KeyInfo): string {
  if (offset === 0) return chordText;
  const chord = parseChord(chordText);
  if (!chord) return chordText;

  const shift = (pc: PitchClass): string => pcToName(toPitchClass(pc + offset), targetKey.accidental);
  const bass = chord.bass === undefined ? '' : `/${shift(chord.bass)}`;
  return shift(chord.root) + chord.quality + bass;
}
