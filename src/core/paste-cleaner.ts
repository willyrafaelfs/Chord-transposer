// Tempel pintar: normalisasi teks dan potong bagian lagu dari satu halaman. Fungsi murni.
// Sumber aturan: docs/09-TEMPEL-PINTAR.md §1–3. Deteksi chord memakai parser.ts.
import { classifyToken, detectFormat, parseSong, splitTokenParens } from './parser';
import type { ParsedLine, SongFormat } from './parser';
import { extractKeyHint } from './song-meta';

export interface CleanResult {
  /** false = tidak ada baris chord; `content` = teks setelah normalisasi saja. */
  ok: boolean;
  content: string;
  /** Baris sebelum awal lagu (bahan metadata). */
  header: string[];
  /** Jumlah baris TIDAK kosong sebelum awal lagu. */
  removedBefore: number;
  /** Jumlah baris TIDAK kosong setelah akhir lagu. */
  removedAfter: number;
  /** Jumlah baris sampah yang dibuang di dalam lagu. */
  removedInside: number;
}

/** Indeks baris pertama dan terakhir lagu (inklusif). */
export interface SongRange {
  start: number;
  end: number;
}

const URL_LINE_RE = /^https?:\/\/\S+$/i;
const JUNK_PREFIX_RE = /^(?:baca juga|lihat juga|advertisement|iklan|sponsored)/i;
/** Huruf polos: chord satu huruf yang juga lazim muncul di indeks artis. */
const PLAIN_LETTER_RE = /^[A-G]$/;
/** `Verse 1`, atau `Verse I` seperti di Ultimate Guitar. */
const SECTION_NUMBER_RE = /^(?:\d+|[IVX]+)$/;
/** Label berkurung siku: `[Verse]`. */
const BRACKETED_RE = /^\[(.*)\]$/;
const TAB_WIDTH = 8;

function expandTabs(line: string): string {
  let result = '';
  for (const char of line) {
    result += char === '\t' ? ' '.repeat(TAB_WIDTH - (result.length % TAB_WIDTH)) : char;
  }
  return result;
}

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .split('\n')
    .map((line) => expandTabs(line).trimEnd())
    .join('\n');
}

const isBlank = (line: string): boolean => line.trim() === '';

function isJunk(line: string): boolean {
  const text = line.trim();
  return URL_LINE_RE.test(text) || JUNK_PREFIX_RE.test(text);
}

function parseLine(line: string): ParsedLine {
  return parseSong(line).lines[0];
}

/** Baris berikutnya yang tidak kosong berupa lirik dengan minimal 2 kata. */
function followedByLyric(lines: readonly string[], index: number): boolean {
  const next = lines.slice(index + 1).find((line) => !isBlank(line));
  if (next === undefined) return false;
  return parseLine(next).kind === 'lyric' && next.trim().split(/\s+/).length >= 2;
}

function isSongLine(lines: readonly string[], index: number, format: SongFormat): boolean {
  if (format === 'inline') return detectFormat(lines[index]) === 'inline';

  const parsed = parseLine(lines[index]);
  if (parsed.kind !== 'chords') return false;

  const chords = parsed.tokens.filter((token) => token.chord !== null);
  // `Key: C` itu keterangan kunci, bukan lagu.
  if (chords.length === 1 && extractKeyHint([lines[index]]) !== null) return false;
  const strong =
    chords.length >= 2 ||
    parsed.tokens.some((token) => token.chord === null && classifyToken(token.text) === 'label') ||
    !PLAIN_LETTER_RE.test(splitTokenParens(chords[0].text).core);
  return strong || followedByLyric(lines, index);
}

/** Baris yang isinya hanya label, mis. `Intro` atau `Verse 1:`. */
function isLabelOnly(line: string): boolean {
  if (isBlank(line)) return false;
  let previousLabel = false;
  return line
    .trim()
    .replace(BRACKETED_RE, '$1')
    .split(/\s+/)
    .every((token) => {
      const label = classifyToken(token) === 'label' || (previousLabel && SECTION_NUMBER_RE.test(token));
      previousLabel = label;
      return label;
    });
}

/** Mundurkan awal lagu ke baris label di atasnya (boleh melewati 1 baris kosong). */
function includeLabelAbove(lines: readonly string[], start: number): number {
  let above = start - 1;
  if (above >= 0 && isBlank(lines[above])) above--;
  return above >= 0 && isLabelOnly(lines[above]) ? above : start;
}

/** `lines` harus sudah dinormalkan. `null` kalau tidak ada baris lagu. */
export function findSongRange(lines: readonly string[]): SongRange | null {
  const format = detectFormat(lines.join('\n'));
  const songLines = lines.map((_, index) => index).filter((index) => isSongLine(lines, index, format));
  if (songLines.length === 0) return null;

  let end = songLines[songLines.length - 1];
  if (format === 'above') {
    while (end + 1 < lines.length && !isBlank(lines[end + 1]) && !isJunk(lines[end + 1])) end++;
  }
  return { start: includeLabelAbove(lines, songLines[0]), end };
}

const countFilled = (lines: readonly string[]): number => lines.filter((line) => !isBlank(line)).length;

export function cleanPastedSong(raw: string): CleanResult {
  const normalized = normalizeText(raw);
  const lines = normalized.split('\n');
  const range = findSongRange(lines);
  if (!range) {
    return { ok: false, content: normalized, header: [], removedBefore: 0, removedAfter: 0, removedInside: 0 };
  }

  const header = lines.slice(0, range.start);
  const body: string[] = [];
  let removedInside = 0;
  for (const line of lines.slice(range.start, range.end + 1)) {
    if (isJunk(line)) {
      removedInside++;
    } else if (!isBlank(line) || (body.length > 0 && body[body.length - 1] !== '')) {
      body.push(isBlank(line) ? '' : line);
    }
  }
  if (body[body.length - 1] === '') body.pop();

  return {
    ok: true,
    content: body.join('\n'),
    header,
    removedBefore: countFilled(header),
    removedAfter: countFilled(lines.slice(range.end + 1)),
    removedInside,
  };
}
