// Tampilkan peringatan penyimpanan (sekali per jenis) tanpa menghalangi pemakaian.
import { getStore } from '../store/store';
import type { StoreWarning } from '../store/store';
import { showToast } from './components/toast';

const MESSAGES: Record<StoreWarning, string> = {
  unavailable: 'Penyimpanan perangkat tidak tersedia. Lagu hanya tersimpan sampai halaman ditutup.',
  'read-failed': 'Data tersimpan tidak bisa dibaca. Perubahan hanya tersimpan sampai halaman ditutup.',
  'write-failed': 'Gagal menyimpan ke perangkat (penyimpanan mungkin penuh). Perubahan belum tersimpan permanen.',
  corrupt: 'Sebagian data tersimpan rusak. Salinannya sudah diamankan; lagu yang masih utuh tetap dipakai.',
  newer: 'Data dibuat oleh versi aplikasi yang lebih baru. Perubahan tidak disimpan supaya data itu aman.',
};

const shown = new Set<StoreWarning>();

export function warnIfStorageProblem(): void {
  const { warning } = getStore().status();
  if (!warning) return;
  // `write-failed` boleh muncul lagi kalau terulang setelah sempat pulih.
  if (shown.has(warning) && warning !== 'write-failed') return;
  shown.add(warning);
  showToast(MESSAGES[warning], 'warning');
}
