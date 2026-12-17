// Lencana kesulitan per kunci (● / ●● / ●●●). Fungsi murni.
// Sumber aturan: docs/03-ATURAN-MUSIK.md §7.5.
import { keysOfMode, transposeKey } from './keys';
import type { KeyInfo, KeyName } from './keys';
import type { ParsedLine } from './parser';
import { playedLevel, simplifySong } from './simplifier';
import type { EasyLevel, PlayedChord } from './simplifier';
import { transposeSong } from './transposer';

/** 1 = ● mudah, 2 = ●●, 3 = ●●● sulit. */
export type KeyDifficulty = 1 | 2 | 3;

/** Jumlah chord level 3 → lencana: 0 → 1, 1–2 → 2, ≥ 3 → 3. */
export function difficultyFromCount(count: number): KeyDifficulty {
  if (count <= 0) return 1;
  return count <= 2 ? 2 : 3;
}

/**
 * Jumlah chord unik yang hasil akhirnya (chord yang dimainkan) level 3, setelah lagu ditranspose
 * ke `targetKey` dan Mode Mudah dijalankan dengan `level`.
 */
export function countHardChords(
  lines: readonly ParsedLine[],
  offset: number,
  targetKey: KeyInfo,
  level: EasyLevel,
  cache?: Map<string, PlayedChord>,
): number {
  const { played } = simplifySong(transposeSong(lines, offset, targetKey), level, cache);
  const hard = new Set<string>();
  for (const result of played.values()) {
    if (playedLevel(result) === 3) hard.add(result.played);
  }
  return hard.size;
}

/**
 * Lencana untuk 12 kunci tujuan (mode sama dengan kunci asli), urut dari C / Cm.
 * Panggil hanya saat isi lagu atau level berubah; `cache` boleh dioper supaya hasil
 * Mode Mudah per chord dipakai ulang.
 */
export function keyDifficulty(
  lines: readonly ParsedLine[],
  originalKey: KeyInfo,
  level: EasyLevel,
  cache: Map<string, PlayedChord> = new Map(),
): Map<KeyName, KeyDifficulty> {
  const result = new Map<KeyName, KeyDifficulty>();
  for (const target of keysOfMode(originalKey.minor)) {
    const offset = target.root - originalKey.root;
    const key = transposeKey(originalKey, offset);
    result.set(target.name, difficultyFromCount(countHardChords(lines, offset, key, level, cache)));
  }
  return result;
}
