// Tebak kunci asli dari chord. Fungsi murni.
// Sumber aturan: docs/09-TEMPEL-PINTAR.md §5.
import type { Chord } from './chord';
import { ALL_KEYS } from './keys';
import type { KeyInfo, KeyName } from './keys';
import { toPitchClass } from './notes';
import type { ParsedLine } from './parser';
import { analyzeQuality } from './quality';

export interface KeyGuess {
  key: KeyName;
  confidence: 'high' | 'low';
  score: number;
}

/** `any` = tanpa terts jelas (sus, power chord): cocok dengan derajat mayor atau minor. */
type ChordClass = 'major' | 'minor' | 'dim' | 'aug' | 'any';

/** [interval dari tonika, golongan]. Elemen pertama = tonika. */
type Degrees = readonly (readonly [number, ChordClass])[];

const MAJOR_DEGREES: Degrees = [
  [0, 'major'], [2, 'minor'], [4, 'minor'], [5, 'major'], [7, 'major'], [9, 'minor'], [11, 'dim'],
];
const MINOR_DEGREES: Degrees = [
  [0, 'minor'], [2, 'dim'], [3, 'major'], [5, 'minor'], [7, 'minor'], [7, 'major'], [8, 'major'], [10, 'major'],
];

const MATCH_POINTS = 1;
const TONIC_POINTS = 2;
const FIRST_LAST_POINTS = 3;
const HIGH_MARGIN = 3;
const HIGH_MATCH_RATIO = 0.7;

function classify(chord: Chord): ChordClass {
  const { third, fifth } = analyzeQuality(chord.quality);
  if (fifth !== 'perfect') return fifth;
  if (third === 'minor') return 'minor';
  return third === 'major' ? 'major' : 'any';
}

function fits(chord: Chord, key: KeyInfo, [interval, wanted]: Degrees[number]): boolean {
  if (chord.root !== toPitchClass(key.root + interval)) return false;
  const found = classify(chord);
  return found === wanted || (found === 'any' && (wanted === 'major' || wanted === 'minor'));
}

function scoreKey(chords: readonly Chord[], key: KeyInfo) {
  const degrees = key.minor ? MINOR_DEGREES : MAJOR_DEGREES;
  let score = 0;
  let matched = 0;
  chords.forEach((chord, index) => {
    if (!degrees.some((degree) => fits(chord, key, degree))) return;
    matched++;
    score += MATCH_POINTS;
    if (!fits(chord, key, degrees[0])) return;
    score += TONIC_POINTS;
    if (index === 0) score += FIRST_LAST_POINTS;
    if (index === chords.length - 1) score += FIRST_LAST_POINTS;
  });
  return { key, score, matched };
}

/** `null` kalau lagu tidak punya chord. */
export function detectKey(lines: readonly ParsedLine[]): KeyGuess | null {
  const chords = lines.flatMap((line) =>
    line.kind === 'chords' ? line.tokens.flatMap((token) => (token.chord ? [token.chord] : [])) : [],
  );
  if (chords.length === 0) return null;

  const firstRoot = chords[0].root;
  const [best, second] = ALL_KEYS.map((key) => scoreKey(chords, key)).sort(
    (a, b) =>
      b.score - a.score ||
      Number(a.key.minor) - Number(b.key.minor) ||
      Number(b.key.root === firstRoot) - Number(a.key.root === firstRoot) ||
      a.key.root - b.key.root,
  );
  const clear = best.score >= second.score + HIGH_MARGIN && best.matched / chords.length >= HIGH_MATCH_RATIO;
  return { key: best.key.name, confidence: clear ? 'high' : 'low', score: best.score };
}
