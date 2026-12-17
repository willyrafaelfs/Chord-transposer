// "Pas layar": font lagu mengecil supaya baris terpanjang muat (docs/05-UI-UX.md §3).
// Baris tidak pernah di-wrap; kalau font sudah minimum, sisa overflow digeser horizontal.
import type { ParsedLine } from '../core/parser';
import { chordLineToString } from '../core/transposer';
import { FONT_SIZE_RANGE } from '../store/schema';

/** Langkah tombol A−/A+ (px). */
export const FONT_STEP = 2;

/** Lebar satu karakter monospace dibanding ukuran font (perkiraan dokumen). */
export const DEFAULT_CHAR_WIDTH_RATIO = 0.6;

export interface FitInput {
  userSize: number;
  /** Lebar area teks lagu dalam px (tanpa padding). */
  availableWidth: number;
  /** Jumlah karakter baris terpanjang. */
  longestLine: number;
  /** Lebar karakter / ukuran font, hasil ukur font yang dipakai. */
  charWidthRatio?: number;
}

/** `min(ukuranPengguna, lebar / (panjangMaks × rasio))`, minimal 12px, dibulatkan ke bawah 0,1px. */
export function fitFontSize(input: FitInput): number {
  const ratio = input.charWidthRatio ?? DEFAULT_CHAR_WIDTH_RATIO;
  if (input.longestLine <= 0 || input.availableWidth <= 0 || ratio <= 0) return input.userSize;
  const fit = Math.floor((input.availableWidth / (input.longestLine * ratio)) * 10) / 10;
  return Math.max(FONT_SIZE_RANGE.min, Math.min(input.userSize, fit));
}

/** Jumlah karakter baris terpanjang (baris chord sesudah dirapikan, atau lirik). */
export function longestLineLength(lines: readonly ParsedLine[]): number {
  let longest = 0;
  for (const line of lines) {
    const length = line.kind === 'chords' ? chordLineToString(line.tokens).length : line.kind === 'lyric' ? line.text.length : 0;
    longest = Math.max(longest, length);
  }
  return longest;
}
