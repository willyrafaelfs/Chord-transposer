// Kunci tertulis, capo sumber, serta judul & artis dari baris di atas lagu. Fungsi murni.
// Sumber aturan: docs/09-TEMPEL-PINTAR.md §4.
import { parseKey } from './keys';
import type { KeyName } from './keys';

export interface TitleArtist {
  title: string;
  artist: string;
}

const KEY_HINT_RE = /\b(?:do|key|kunci(?: dasar)?|nada(?: dasar)?)\s*[=:]\s*([A-G][#b]?m?)(?![\w#])/i;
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

/** Kunci tertulis pertama (`Do = C`), sudah dinormalkan ke nama di tabel kunci. */
export function extractKeyHint(lines: readonly string[]): KeyName | null {
  for (const line of lines) {
    const match = KEY_HINT_RE.exec(line);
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
    const capo = Number(CAPO_RE.exec(line)?.[1] ?? 0);
    if (capo > 0) return capo;
  }
  return null;
}

function titleArtistFromLine(line: string): TitleArtist | null {
  const text = line.split(' | ')[0].trim();
  if (text === '' || text.length > MAX_TITLE_LINE) return null;
  if (DOMAIN_RE.test(text) || !KEYWORD_RE.test(text)) return null;

  const cleaned = text
    .replace(PAREN_NOTE_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(PREFIX_RE, '')
    .replace(SUFFIX_RE, '');
  const hyphen = HYPHEN_RE.exec(cleaned);
  if (!hyphen) return null;

  const title = cleaned.slice(0, hyphen.index).trim();
  const artist = cleaned.slice(hyphen.index + hyphen[0].length).trim();
  return title && artist ? { title, artist } : null;
}

/** Tebakan "judul - artis" dari baris pertama yang cocok. */
export function extractTitleArtist(lines: readonly string[]): TitleArtist | null {
  for (const line of lines) {
    const found = titleArtistFromLine(line);
    if (found) return found;
  }
  return null;
}
