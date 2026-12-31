// URL tombol "Cari chord" (docs/09-TEMPEL-PINTAR.md §6). Fungsi murni.

/** `null` kalau judul kosong. */
export function chordSearchUrl(title: string, artist: string): string | null {
  if (title.trim() === '') return null;
  const query = `${title} ${artist} chord`.replace(/\s+/g, ' ').trim();
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
