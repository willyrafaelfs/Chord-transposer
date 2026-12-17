// Daftar kunci, aturan kres/mol per kunci, hitung offset. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §2.
import { noteToPc, toPitchClass } from './notes';
import type { Accidental, PitchClass } from './notes';

export type KeyName = string;

export interface KeyInfo {
  name: KeyName;
  root: PitchClass;
  minor: boolean;
  /** Dipakai saat menulis nama chord hasil transpose. */
  accidental: Accidental;
}

/** Nama kunci mayor, indeks = pitch class. */
export const MAJOR_KEY_NAMES: readonly KeyName[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Nama kunci minor, indeks = pitch class. */
export const MINOR_KEY_NAMES: readonly KeyName[] = [
  'Cm', 'C#m', 'Dm', 'D#m', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm',
];

/** Mayor relatif yang memakai tabel FLAT: F, Bb, Eb, Ab, Db. */
const FLAT_RELATIVE_MAJORS: ReadonlySet<PitchClass> = new Set<PitchClass>([5, 10, 3, 8, 1]);

const KEY_RE = /^([A-G][#b]*)(m?)$/;

function accidentalForKey(root: PitchClass, minor: boolean): Accidental {
  const relativeMajor = minor ? toPitchClass(root + 3) : root;
  return FLAT_RELATIVE_MAJORS.has(relativeMajor) ? 'flat' : 'sharp';
}

/** Kunci dari pitch class root + jenis, dengan nama dari tabel §2. */
export function keyFromPc(root: PitchClass, minor: boolean): KeyInfo {
  return {
    name: (minor ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES)[root],
    root,
    minor,
    accidental: accidentalForKey(root, minor),
  };
}

/** 12 kunci sejenis (mayor atau minor), urut pitch class 0–11. Untuk dropdown kunci. */
export function keysOfMode(minor: boolean): KeyInfo[] {
  return Array.from({ length: 12 }, (_, pc) => keyFromPc(toPitchClass(pc), minor));
}

/** 24 kunci: 12 mayor lalu 12 minor. */
export const ALL_KEYS: readonly KeyInfo[] = [...keysOfMode(false), ...keysOfMode(true)];

/**
 * Baca kunci yang ditulis pengguna (boleh ejaan lain: `C#`, `Gb`, `A#m`, `Ebm`)
 * dan normalkan ke nama di tabel §2. `null` kalau bukan kunci.
 */
export function parseKey(input: string): KeyInfo | null {
  const match = KEY_RE.exec(input.trim());
  if (!match) return null;
  const root = noteToPc(match[1]);
  if (root === null) return null;
  return keyFromPc(root, match[2] === 'm');
}

/** Normalkan offset ke rentang tampilan −5..+6 (mis. +11 → −1). */
export function normalizeOffset(offset: number): number {
  const pc = toPitchClass(offset);
  return pc > 6 ? pc - 12 : pc;
}

/** Offset dari kunci asli ke kunci tujuan, sudah dinormalkan. */
export function keyOffset(from: KeyInfo, to: KeyInfo): number {
  return normalizeOffset(to.root - from.root);
}

/** Kunci hasil menggeser `key` sebanyak `offset` semitone (jenis mayor/minor tetap). */
export function transposeKey(key: KeyInfo, offset: number): KeyInfo {
  return keyFromPc(toPitchClass(key.root + offset), key.minor);
}

/** Offset untuk ditampilkan: `+2`, `−2` (tanda minus U+2212), atau `0`. Dinormalkan dulu. */
export function formatOffset(offset: number): string {
  const n = normalizeOffset(offset);
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${-n}`;
  return '0';
}

/** Teks info kunci (§2): `Asli C → Sekarang D (+2)`, atau `Kunci asli: C` kalau offset 0. */
export function keyInfoText(original: KeyInfo, offset: number): string {
  if (normalizeOffset(offset) === 0) return `Kunci asli: ${original.name}`;
  const current = transposeKey(original, offset);
  return `Asli ${original.name} → Sekarang ${current.name} (${formatOffset(offset)})`;
}
