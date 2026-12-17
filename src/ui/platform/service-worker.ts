// Daftarkan service worker (dibuat saat build oleh scripts/pwa-plugin.ts) supaya aplikasi bisa
// dipasang & dibuka tanpa internet. Hanya di build produksi dan konteks aman (HTTPS/localhost):
// saat `npm run dev` atau dibuka lewat IP lokal (http) fitur ini memang tidak ada.
import { showToast } from '../components/toast';

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const container = navigator.serviceWorker;
  const hadController = container.controller !== null;
  container.addEventListener('controllerchange', () => {
    // Pertama kali dipasang tidak perlu pemberitahuan; hanya saat versi baru menggantikan yang lama.
    if (hadController) showToast('Versi baru aplikasi sudah terpasang. Tutup lalu buka lagi untuk memakainya.');
  });
  window.addEventListener('load', () => {
    container.register('./sw.js').catch((error: unknown) => {
      console.warn('Service worker gagal didaftarkan; aplikasi tetap jalan tanpa mode offline.', error);
    });
  });
}
