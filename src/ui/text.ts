// Teks tampilan kecil yang dipakai beberapa layar.
import type { KeyDifficulty } from '../core/key-difficulty';
import type { EasyLevel } from '../core/simplifier';

/** Judul lagu untuk ditampilkan; judul kosong → "Tanpa judul". */
export function songTitle(song: { title: string }): string {
  return song.title.trim() || 'Tanpa judul';
}

const DIFFICULTY_DOTS: Readonly<Record<KeyDifficulty, string>> = { 1: '●', 2: '●●', 3: '●●●' };
const DIFFICULTY_WORDS: Readonly<Record<KeyDifficulty, string>> = { 1: 'mudah', 2: 'sedang', 3: 'sulit' };

/** Lencana kesulitan kunci: ● / ●● / ●●●. */
export function difficultyDots(difficulty: KeyDifficulty): string {
  return DIFFICULTY_DOTS[difficulty];
}

/** Lencana dalam kata, untuk pembaca layar. */
export function difficultyWord(difficulty: KeyDifficulty): string {
  return DIFFICULTY_WORDS[difficulty];
}

/** Pesan kalau lagu gagal disimpan karena error tak terduga. */
export const SAVE_FAILED_MESSAGE = 'Lagu gagal disimpan. Coba lagi.';

/** Label level Mode Mudah di UI. */
export const EASY_LEVEL_LABELS: Readonly<Record<EasyLevel, string>> = {
  original: 'Asli',
  simple: 'Sederhana',
  easiest: 'Paling mudah',
};
