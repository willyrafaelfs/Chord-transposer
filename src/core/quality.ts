// Analisis kualitas chord (terts, kwint, ekstensi) dan core chord. Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §7.1.

export type Third = 'major' | 'minor' | 'sus2' | 'sus4' | 'none';
export type Fifth = 'perfect' | 'dim' | 'aug';

export interface QualityInfo {
  third: Third;
  fifth: Fifth;
  /** Mis. "7", "maj7", "9", "add9", "6", "b5", "#9" — urut dari kiri, ditulis apa adanya. */
  extensions: string[];
  /** "", "m", "dim", "aug", "sus2", "sus4", "5", atau kualitas asli untuk kombinasi lain. */
  coreQuality: string;
}

const MINOR_BY_SYMBOL_RE = /dim|°|m7b5|ø/;
const DIM_FIFTH_RE = /dim|°|b5|m7b5|ø/;
const AUG_FIFTH_RE = /aug|\+|#5/;

/** `min`, `m` (bukan `maj`), atau `-` di awal kualitas. */
const LEADING_MINOR_RE = /^(?:min|m(?!aj)|-)/;
/** Bagian yang sudah diwakili third/fifth, plus tanda baca, di mana saja. */
const NON_EXTENSION_RE = /sus[24]?|dim|aug|°|ø|\+|no\d+|omit\d+|[(),]/g;
const EXTENSION_TOKEN_RE = /maj\d+|M\d+|[Δ^]\d*|add\d+|[#b]\d+|\d+/g;

function detectThird(quality: string): Third {
  if (quality.includes('sus2')) return 'sus2';
  if (quality.includes('sus')) return 'sus4';
  if (quality === '5') return 'none';
  if (MINOR_BY_SYMBOL_RE.test(quality)) return 'minor';
  if (quality.startsWith('m') && !quality.startsWith('maj')) return 'minor';
  if (quality.startsWith('-')) return 'minor';
  return 'major';
}

function detectFifth(quality: string): Fifth {
  if (DIM_FIFTH_RE.test(quality)) return 'dim';
  if (AUG_FIFTH_RE.test(quality)) return 'aug';
  return 'perfect';
}

function coreQualityOf(third: Third, fifth: Fifth, quality: string): string {
  if (third === 'sus2') return 'sus2';
  if (third === 'sus4') return 'sus4';
  if (third === 'none') return '5';
  if (third === 'major' && fifth === 'perfect') return '';
  if (third === 'minor' && fifth === 'perfect') return 'm';
  if (third === 'minor' && fifth === 'dim') return 'dim';
  if (third === 'major' && fifth === 'aug') return 'aug';
  return quality;
}

function extractExtensions(quality: string): string[] {
  if (quality === '5') return [];
  const rest = quality.replace(LEADING_MINOR_RE, '').replace(NON_EXTENSION_RE, '');
  return rest.match(EXTENSION_TOKEN_RE) ?? [];
}

/** Analisis teks kualitas chord (bagian setelah root, mis. "m7b5", "7(#9)"). */
export function analyzeQuality(quality: string): QualityInfo {
  const third = detectThird(quality);
  const fifth = detectFifth(quality);
  return {
    third,
    fifth,
    extensions: extractExtensions(quality),
    coreQuality: coreQualityOf(third, fifth, quality),
  };
}
