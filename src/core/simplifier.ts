// Tangga Mode Mudah. Fungsi murni, tanpa state global.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §7.2–7.4. Pengguna main TANPA capo: satu-satunya cara
// mempermudah adalah mengganti chord dengan chord lain yang tetap masuk.
import { formatChord, parseChord } from './chord';
import { splitTokenParens } from './parser';
import type { ChordToken, ParsedLine } from './parser';
import { alignChordTokens } from './transposer';
import type { Chord } from './chord';
import { analyzeQuality } from './quality';
import type { QualityInfo } from './quality';
import { colorSubstitutes, lookupQuality, powerChord, voicingsFor } from './voicings';
import type { Voicing } from './voicings';

/** Level Mode Mudah. UI: Asli / Sederhana / Paling mudah. */
export type EasyLevel = 'original' | 'simple' | 'easiest';

export const EASY_LEVELS: readonly EasyLevel[] = ['original', 'simple', 'easiest'];

export function isEasyLevel(value: string): value is EasyLevel {
  return (EASY_LEVELS as readonly string[]).includes(value);
}

function isPowerChordSafe(original: QualityInfo, candidate: QualityInfo): boolean {
  return (
    candidate.third === 'none' &&
    candidate.fifth === 'perfect' &&
    original.fifth === 'perfect' &&
    (original.third === 'major' || original.third === 'minor') // sus tidak pernah dibuang
  );
}

function isSafeChord(original: Chord, candidate: Chord): boolean {
  if (candidate.root !== original.root) return false;
  const a = analyzeQuality(original.quality);
  const b = analyzeQuality(candidate.quality);
  if (b.third === a.third && b.fifth === a.fifth) return true;
  return isPowerChordSafe(a, b);
}

/**
 * Aturan pengaman §7.2: pengganti sah hanya jika root sama dan third & fifth sama.
 * Pengecualian: power chord untuk chord mayor/minor dengan kwint perfect (bukan sus).
 */
export function isSafeSubstitute(original: string, candidate: string): boolean {
  const a = parseChord(original);
  const b = parseChord(candidate);
  return a !== null && b !== null && isSafeChord(a, b);
}

export type LadderStep = 0 | 1 | 2 | 3 | 4 | 5;

export interface PlayedChord {
  /** Chord setelah transpose, mis. "A/C#". */
  original: string;
  /** Chord yang dimainkan, mis. "A". */
  played: string;
  voicing: Voicing | null;
  step: LadderStep;
}

/** Step maksimum per level (§7.3). */
const MAX_STEP: Readonly<Record<EasyLevel, LadderStep>> = { original: 0, simple: 3, easiest: 5 };

interface Candidate {
  chord: Chord;
  voicing: Voicing;
  step: LadderStep;
}

/** Level kesulitan chord yang dimainkan; tanpa voicing dianggap 3 (§7.4). */
export function playedLevel(played: PlayedChord): 1 | 2 | 3 {
  return played.voicing?.level ?? 3;
}

/** Kandidat tangga §7.3 untuk chord X, urut step lalu urutan voicing di tabel. */
function ladder(x: Chord, maxStep: LadderStep): Candidate[] {
  const info = analyzeQuality(x.quality);
  const noSlash: Chord = { root: x.root, rootText: x.rootText, quality: x.quality };
  const core: Chord = { root: x.root, rootText: x.rootText, quality: info.coreQuality };
  const result: Candidate[] = [];

  const add = (chord: Chord, step: LadderStep, kind: Voicing['kind'] | 'any'): void => {
    if (step > maxStep) return;
    for (const voicing of voicingsFor(chord.root, chord.quality, chord.bass)) {
      if (kind === 'any' || voicing.kind === kind) result.push({ chord, voicing, step });
    }
  };

  // 0: X dengan voicing full
  add(x, 0, 'full');
  // 1: X tanpa bass slash (hanya jika X punya slash)
  if (x.bass !== undefined) add(noSlash, 1, 'full');
  // 2: root + coreQuality (hanya jika berbeda dari step 1; ejaan setara dianggap sama, mis. Amin = Am)
  const isPlainTriad = lookupQuality(x.quality) === info.coreQuality;
  if (!isPlainTriad) add(core, 2, 'full');
  // 3: voicing mini dari X, X tanpa slash, root + coreQuality
  const seen = new Set<string>();
  for (const chord of [x, noSlash, core]) {
    const name = formatChord(chord);
    if (seen.has(name)) continue;
    seen.add(name);
    add(chord, 3, 'mini');
  }
  // 4: substitusi warna — hanya untuk triad polos (supaya F7 tidak jadi Fmaj7)
  if (isPlainTriad && maxStep >= 4) {
    for (const quality of colorSubstitutes(x.root, info.coreQuality)) {
      add({ root: x.root, rootText: x.rootText, quality }, 4, 'any');
    }
  }
  // 5: power chord (hanya fifth perfect & third mayor/minor; sus tidak pernah dibuang)
  const power: Chord = { root: x.root, rootText: x.rootText, quality: '5' };
  if (maxStep >= 5 && isSafeChord(x, power)) result.push({ chord: power, voicing: powerChord(x.root), step: 5 });

  // Pengaman ganda: setiap kandidat wajib lolos aturan §7.2.
  return result.filter((c) => c.step === 0 || isSafeChord(x, c.chord));
}

/** Pemilihan §7.4: level 1 pertama; kalau tidak ada, level terendah (seri → step terkecil). */
function choose(candidates: readonly Candidate[]): Candidate | undefined {
  const easy = candidates.find((c) => c.voicing.level === 1);
  if (easy) return easy;
  let best: Candidate | undefined;
  for (const c of candidates) {
    if (!best || c.voicing.level < best.voicing.level) best = c; // urutan sudah step terkecil dulu
  }
  return best;
}

/**
 * Chord yang dimainkan untuk chord X (sudah ditranspose) di level Mode Mudah tertentu.
 * Nama memakai ejaan root X. Tanpa kandidat → X apa adanya, voicing null.
 */
export function simplifyChord(chord: string, level: EasyLevel): PlayedChord {
  const x = parseChord(chord);
  const picked = x ? choose(ladder(x, MAX_STEP[level])) : undefined;
  if (!picked) return { original: chord, played: chord, voicing: null, step: 0 };
  return {
    original: chord,
    played: picked.step === 0 ? chord : formatChord(picked.chord),
    voicing: picked.voicing,
    step: picked.step,
  };
}

export interface SimplifiedSong {
  lines: ParsedLine[];
  /** Per chord unik (teks hasil transpose tanpa kurung) → chord yang dimainkan. */
  played: Map<string, PlayedChord>;
}

/**
 * Terapkan Mode Mudah ke seluruh lagu (setelah transpose): ganti nama chord, rapikan kolom (§6).
 * `cache` (kunci `level|chord`) boleh dioper dari luar supaya hasil dipakai ulang; tidak ada state global.
 * Input tidak diubah.
 */
export function simplifySong(
  lines: readonly ParsedLine[],
  level: EasyLevel,
  cache: Map<string, PlayedChord> = new Map(),
): SimplifiedSong {
  const played = new Map<string, PlayedChord>();

  const lookup = (chord: string): PlayedChord => {
    const key = `${level}|${chord}`;
    let result = cache.get(key);
    if (!result) {
      result = simplifyChord(chord, level);
      cache.set(key, result);
    }
    if (!played.has(chord)) played.set(chord, result);
    return result;
  };

  const simplifyToken = (token: ChordToken): ChordToken => {
    if (!token.chord) return token;
    const { open, core, close } = splitTokenParens(token.text);
    const result = lookup(core);
    if (result.played === core) return token;
    return { col: token.col, text: open + result.played + close, chord: parseChord(result.played), original: core };
  };

  const out = lines.map((line): ParsedLine => {
    if (line.kind !== 'chords') return line;
    return { kind: 'chords', tokens: alignChordTokens(line.tokens.map(simplifyToken)) };
  });
  return { lines: out, played };
}
