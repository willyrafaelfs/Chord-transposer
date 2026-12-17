// Deteksi format, klasifikasi token, deteksi baris chord, konversi inline. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §5.
import { parseChord } from './chord';
import type { Chord } from './chord';

export type SongFormat = 'above' | 'inline';

/** `chord: null` = label atau simbol (teksnya tidak pernah diubah). */
export interface ChordToken {
  col: number;
  text: string;
  chord: Chord | null;
  /** Diisi Mode Mudah kalau chord diganti: chord hasil transpose sebelum diganti (tanpa kurung). */
  original?: string;
}

export type ParsedLine =
  | { kind: 'chords'; tokens: ChordToken[] }
  | { kind: 'lyric'; text: string }
  | { kind: 'blank' };

export interface ParsedSong {
  format: SongFormat;
  lines: ParsedLine[];
}

export type TokenClass = 'chord' | 'symbol' | 'label' | 'other';

const INLINE_CHORD_RE = /\[([A-G][^\]\s]*)\]/g;
const SYMBOL_RE = /^(\|+|\/+|-+|\.+|[xX]\d+|\d+[xX]|N\.?C\.?|%)$/;
const LABEL_WORD_RE =
  /^(?:intro|int|int\.|interlude|outro|reff|reff\.|ref|chorus|verse|bait|bridge|pre-chorus|prechorus|coda|ending|musik|solo)\d*$/i;
const NUMBER_RE = /^\d+$/;
const TOKEN_RE = /\S+/g;

function count(text: string, char: string): number {
  return text.split(char).length - 1;
}

/**
 * Pisahkan `(` di depan dan `)` di belakang token. `)` di belakang hanya dibuang kalau
 * tidak punya pasangan, supaya kualitas seperti `E7(#9)` tidak terpotong.
 */
export function splitTokenParens(text: string): { open: string; core: string; close: string } {
  const open = text.startsWith('(') ? '(' : '';
  let core = text.slice(open.length);
  let close = '';
  if (core.endsWith(')') && count(core, ')') > count(core, '(')) {
    core = core.slice(0, -1);
    close = ')';
  }
  return { open, core, close };
}

/** Klasifikasi satu token (tanpa konteks token sebelumnya). */
export function classifyToken(text: string): TokenClass {
  const { core } = splitTokenParens(text);
  if (parseChord(core)) return 'chord';
  if (SYMBOL_RE.test(core)) return 'symbol';
  if (core.endsWith(':') || LABEL_WORD_RE.test(core)) return 'label';
  return 'other';
}

/** Format inline jika ada `[...]` yang isinya chord valid; selain itu above. */
export function detectFormat(text: string): SongFormat {
  for (const match of text.matchAll(INLINE_CHORD_RE)) {
    if (parseChord(match[1])) return 'inline';
  }
  return 'above';
}

function splitLines(text: string): string[] {
  return text.split(/\r?\n/);
}

function isBlank(line: string): boolean {
  return line.trim() === '';
}

/** Baris format above → baris chord, lirik, atau blank. */
function parseAboveLine(line: string): ParsedLine {
  if (isBlank(line)) return { kind: 'blank' };

  const tokens: ChordToken[] = [];
  let chordCount = 0;
  let previous: TokenClass | null = null;

  for (const match of line.matchAll(TOKEN_RE)) {
    const text = match[0];
    let cls = classifyToken(text);
    if (cls === 'other' && previous === 'label' && NUMBER_RE.test(text)) cls = 'label';
    if (cls === 'other') return { kind: 'lyric', text: line };

    const chord = cls === 'chord' ? parseChord(splitTokenParens(text).core) : null;
    if (chord) chordCount++;
    tokens.push({ col: match.index, text, chord });
    previous = cls;
  }

  return chordCount > 0 ? { kind: 'chords', tokens } : { kind: 'lyric', text: line };
}

/** Baris format inline → [baris chord, baris lirik], atau satu baris lirik/blank kalau tanpa chord. */
function parseInlineLine(line: string): ParsedLine[] {
  const tokens: ChordToken[] = [];
  let lyric = '';
  let last = 0;

  for (const match of line.matchAll(INLINE_CHORD_RE)) {
    const chord = parseChord(match[1]);
    if (!chord) continue; // bukan chord: biarkan sebagai teks lirik
    lyric += line.slice(last, match.index);
    tokens.push({ col: lyric.length, text: match[1], chord });
    last = match.index + match[0].length;
  }

  if (tokens.length === 0) return [isBlank(line) ? { kind: 'blank' } : { kind: 'lyric', text: line }];

  lyric += line.slice(last);
  const result: ParsedLine[] = [{ kind: 'chords', tokens }];
  if (!isBlank(lyric)) result.push({ kind: 'lyric', text: lyric });
  return result;
}

/** Baca teks lagu: deteksi format, lalu ubah tiap baris menjadi ParsedLine. */
export function parseSong(text: string): ParsedSong {
  const format = detectFormat(text);
  const rawLines = splitLines(text);
  const lines =
    format === 'inline' ? rawLines.flatMap(parseInlineLine) : rawLines.map(parseAboveLine);
  return { format, lines };
}

/** Daftar chord unik di lagu (teks tanpa kurung), urut kemunculan. Label & simbol tidak ikut. */
export function collectChords(lines: readonly ParsedLine[]): string[] {
  const seen = new Set<string>();
  for (const line of lines) {
    if (line.kind !== 'chords') continue;
    for (const token of line.tokens) {
      if (token.chord) seen.add(splitTokenParens(token.text).core);
    }
  }
  return [...seen];
}
