// Transpose seluruh lagu + jaga perataan kolom. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §4 dan §6.
import { parseChord, transposeChord } from './chord';
import type { KeyInfo } from './keys';
import { splitTokenParens } from './parser';
import type { ChordToken, ParsedLine } from './parser';

/**
 * Susun ulang kolom token (§6): tiap token tetap di kolom aslinya, kecuali tertabrak
 * token sebelumnya; antar token minimal 1 spasi. Token harus urut kiri ke kanan.
 */
export function alignChordTokens(tokens: readonly ChordToken[]): ChordToken[] {
  let pos = 0;
  return tokens.map((token) => {
    const col = Math.max(token.col, pos);
    pos = col + token.text.length + 1;
    return { ...token, col };
  });
}

/** Tulis baris chord sebagai teks (dengan perataan §6, tanpa spasi di akhir). */
export function chordLineToString(tokens: readonly ChordToken[]): string {
  let line = '';
  for (const token of alignChordTokens(tokens)) {
    line = line.padEnd(token.col, ' ') + token.text;
  }
  return line;
}

function transposeToken(token: ChordToken, offset: number, targetKey: KeyInfo): ChordToken {
  if (!token.chord) return token; // label/simbol: teks tidak diubah
  const { open, core, close } = splitTokenParens(token.text);
  const newCore = transposeChord(core, offset, targetKey);
  return { col: token.col, text: open + newCore + close, chord: parseChord(newCore) };
}

/**
 * Geser semua chord di lagu sebanyak `offset` ke kunci `targetKey`, lalu rapikan kolom
 * baris chord. Baris lirik dan blank tidak diubah. Input tidak diubah.
 */
export function transposeSong(lines: readonly ParsedLine[], offset: number, targetKey: KeyInfo): ParsedLine[] {
  return lines.map((line) => {
    if (line.kind !== 'chords') return line;
    const tokens = line.tokens.map((token) => transposeToken(token, offset, targetKey));
    return { kind: 'chords', tokens: alignChordTokens(tokens) };
  });
}
