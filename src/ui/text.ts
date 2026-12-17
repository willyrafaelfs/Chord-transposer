// Teks tampilan kecil yang dipakai beberapa layar.

/** Judul lagu untuk ditampilkan; judul kosong → "Tanpa judul". */
export function songTitle(song: { title: string }): string {
  return song.title.trim() || 'Tanpa judul';
}
