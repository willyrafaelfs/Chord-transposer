// Teks tampilan kecil yang dipakai beberapa layar.
import type { KeyDifficulty } from '../core/key-difficulty';
import type { EasyLevel } from '../core/simplifier';
import type { MergeCounts, MergeSummary } from '../store/schema';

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

/** Nama setlist untuk ditampilkan; kosong → "Setlist tanpa nama". */
export function setlistName(setlist: { name: string }): string {
  return setlist.name.trim() || 'Setlist tanpa nama';
}

export function songCountText(count: number): string {
  return count === 0 ? 'Belum ada lagu' : `${count} lagu`;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Tanggal lokal "YYYY-MM-DD" (bukan UTC, supaya tidak mundur sehari di WIB). */
export function localDateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "2026-12-20" → "20 Des 2026". Format tetap (tidak bergantung data locale browser). */
export function formatSetlistDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return `${day} ${MONTHS_SHORT[month - 1] ?? ''} ${year}`;
}

export function exportFileName(date: Date): string {
  return `chord-transposer-${localDateString(date)}.json`;
}

function countsText(songs: number, setlists: number): string {
  return [songs > 0 ? `${songs} lagu` : null, setlists > 0 ? `${setlists} setlist` : null]
    .filter((part) => part !== null)
    .join(', ');
}

export interface ImportSummaryInput {
  totals: { songs: number; setlists: number };
  summary: MergeSummary;
  dropped: number;
}

/** Ringkasan sebelum import dikonfirmasi (satu poin per baris). */
export function importSummaryText({ totals, summary, dropped }: ImportSummaryInput): string {
  const line = (label: string, key: keyof MergeCounts): string | null => {
    const text = countsText(summary.songs[key], summary.setlists[key]);
    return text ? `• ${label}: ${text}` : null;
  };
  return [
    `File berisi ${totals.songs} lagu dan ${totals.setlists} setlist.`,
    line('Ditambahkan', 'added'),
    line('Diperbarui (versi file lebih baru)', 'updated'),
    line('Dilewati (versi di perangkat ini sama/lebih baru)', 'kept'),
    dropped > 0 ? `• ${dropped} data rusak di file dilewati` : null,
    summary.droppedItems > 0 ? `• ${summary.droppedItems} lagu di setlist dilewati karena lagunya tidak ada` : null,
    'Tidak ada data yang dihapus.',
  ]
    .filter((part) => part !== null)
    .join('\n');
}
