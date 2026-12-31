// Kunci tertulis, capo sumber, serta judul & artis dari baris di atas lagu. Fungsi murni.
// Sumber aturan: docs/09-TEMPEL-PINTAR.md §4.
import { parseKey } from './keys';
import type { KeyName } from './keys';

export interface TitleArtist {
  title: string;
  artist: string;
}

const KEY_HINT_RE = /\b(?:do|key|kunci(?: dasar)?|nada(?: dasar)?)\s*[=:]\s*([A-G][#b]?m?)(?![\w#])/i;
/** Baris yang memang khusus menyebut kunci (bukan kunci yang terselip di tengah baris). */
const KEY_LINE_RE = /^\s*(?:do|key|kunci(?: dasar)?|nada(?: dasar)?)\s*[=:]/i;
const CAPO_RE = /\bcapo\s*[:=]?\s*(\d{1,2})\b/i;

const MAX_TITLE_LINE = 80;
const DOMAIN_RE = /https?:\/\/|www\.|\.(?:com|net|org|id|co)\b/i;
const KEYWORD_RE = /chord|kunci|lirik/i;
const PAREN_NOTE_RE = /\(\s*(?:chord|kunci|lirik)[^)]*\)/gi;
// `dan` / `&` hanya ikut dibuang kalau menyambung dua awalan, supaya judul "Dan" tidak terpotong.
const PREFIX_RE =
  /^(?:(?:lirik lagu|lirik|chord gitar|chords|chord|kunci gitar|kord)\b(?:\s+(?:dan|&)(?=\s+(?:lirik|chords?|kunci gitar|kord)\b))?\s*)+/i;
const SUFFIX_RE = /(?:\s*\b(?:chord gitar|chords|chord|kunci gitar|kord|lirik)\b(?:\s+(?:dan\b|&))?)+\s*$/i;
const HYPHEN_RE = /\s[-–—]\s/;
/** `Judul (Artis)`, setelah awalan "Chord" dibuang. */
const PAREN_ARTIST_RE = /^(.+?)\s*\(([^()]+)\)$/;
/** Ultimate Guitar: `Kunci Gitar <artis> <judul> chord`, tanpa pemisah. */
const WRAPPED_RE = /^kunci gitar\s+(.+?)\s+chords?$/i;
/** Ultimate Guitar menempelkan `Key:` dan `Capo:` ke teks sebelumnya (`EKey: ECapo:`). */
const GLUED_RE = /([A-G#b])(?=(?:Key|Capo):)/g;

const unglue = (line: string): string => line.replace(GLUED_RE, '$1 ');

/** Kunci tertulis pertama (`Do = C`), sudah dinormalkan ke nama di tabel kunci. */
export function extractKeyHint(lines: readonly string[]): KeyName | null {
  for (const line of lines) {
    const match = KEY_HINT_RE.exec(unglue(line));
    if (!match) continue;
    const written = match[1];
    const key = parseKey(written[0].toUpperCase() + written.slice(1).toLowerCase());
    if (key) return key.name;
  }
  return null;
}

/** Capo pertama yang ditulis sumber. 0 dianggap tidak ada. */
export function extractCapo(lines: readonly string[]): number | null {
  for (const line of lines) {
    const capo = Number(CAPO_RE.exec(unglue(line))?.[1] ?? 0);
    if (capo > 0) return capo;
  }
  return null;
}

/** Teks judul halaman yang layak dibaca, sudah dipotong di `" | "`. */
function candidate(line: string): string | null {
  const text = line.split(' | ')[0].trim();
  return text === '' || text.length > MAX_TITLE_LINE || DOMAIN_RE.test(text) ? null : text;
}

function stripKeywords(text: string): string {
  return text
    .replace(PAREN_NOTE_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(PREFIX_RE, '')
    .replace(SUFFIX_RE, '');
}

function pair(title: string, artist: string): TitleArtist | null {
  return title.trim() && artist.trim() ? { title: title.trim(), artist: artist.trim() } : null;
}

/** `Chord Judul - Artis`. */
function fromHyphen(line: string): TitleArtist | null {
  const text = candidate(line);
  if (text === null || !KEYWORD_RE.test(text)) return null;
  const cleaned = stripKeywords(text);
  const hyphen = HYPHEN_RE.exec(cleaned);
  return hyphen ? pair(cleaned.slice(0, hyphen.index), cleaned.slice(hyphen.index + hyphen[0].length)) : null;
}

/** `Chord Judul (Artis)`. */
function fromParentheses(line: string): TitleArtist | null {
  const text = candidate(line);
  if (text === null || !PREFIX_RE.test(text)) return null;
  const match = PAREN_ARTIST_RE.exec(stripKeywords(text));
  return match ? pair(match[1], match[2]) : null;
}

/** Judul dan artis di dua baris tepat di atas `Key: …`; nama album sesudah koma dibuang. */
function fromLinesAboveKey(lines: readonly string[]): TitleArtist | null {
  const filled = lines.filter((line) => line.trim() !== '');
  const at = filled.findIndex((line) => KEY_LINE_RE.test(line) && extractKeyHint([line]) !== null);
  if (at < 2) return null;
  const [title, artist] = filled.slice(at - 2, at).map(candidate);
  if (!title || !artist || title.includes(':') || artist.includes(':')) return null;
  return pair(title, artist.split(',')[0]);
}

/** Judul tanpa artis: keduanya menyatu dan tidak bisa dipisah dengan pasti. */
function fromWrappedTitle(line: string): TitleArtist | null {
  const match = WRAPPED_RE.exec(candidate(line) ?? '');
  return match ? { title: match[1], artist: '' } : null;
}

function firstMatch(lines: readonly string[], read: (line: string) => TitleArtist | null): TitleArtist | null {
  for (const line of lines) {
    const found = read(line);
    if (found) return found;
  }
  return null;
}

/** Pola paling pasti dicoba dulu di semua baris. `artist` bisa kosong. */
export function extractTitleArtist(lines: readonly string[]): TitleArtist | null {
  return (
    firstMatch(lines, fromHyphen) ??
    firstMatch(lines, fromParentheses) ??
    fromLinesAboveKey(lines) ??
    firstMatch(lines, fromWrappedTitle)
  );
}
