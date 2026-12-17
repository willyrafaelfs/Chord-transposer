// Pembuat ID lagu/setlist.
// `crypto.randomUUID` hanya ada di secure context (HTTPS atau localhost). Saat aplikasi dibuka di HP
// lewat `http://192.168.x.x` (npm run dev -- --host) fungsi itu tidak ada, jadi dipakai
// `crypto.getRandomValues` (tersedia di semua konteks) untuk membuat UUID v4.

export interface RandomSource {
  randomUUID?: () => string;
  getRandomValues(array: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer>;
}

const hex = (byte: number): string => byte.toString(16).padStart(2, '0');

export function createId(source: RandomSource = globalThis.crypto): string {
  if (typeof source.randomUUID === 'function') return source.randomUUID();
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // versi 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // varian RFC 4122
  const h = Array.from(bytes, hex).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
