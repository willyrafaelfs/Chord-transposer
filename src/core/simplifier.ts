// Tangga Mode Mudah. Fungsi murni, tanpa state global.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §7.2–7.4. Pengguna main TANPA capo: satu-satunya cara
// mempermudah adalah mengganti chord dengan chord lain yang tetap masuk.
import { parseChord } from './chord';
import type { Chord } from './chord';
import { analyzeQuality } from './quality';
import type { QualityInfo } from './quality';

/** Level Mode Mudah. UI: Asli / Sederhana / Paling mudah. */
export type EasyLevel = 'original' | 'simple' | 'easiest';

export const EASY_LEVELS: readonly EasyLevel[] = ['original', 'simple', 'easiest'];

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
