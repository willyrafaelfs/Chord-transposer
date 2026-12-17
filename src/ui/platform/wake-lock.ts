// Screen Wake Lock: layar tetap menyala selama lagu terbuka (docs/05-UI-UX.md §3).
// Butuh secure context (HTTPS atau localhost). Lewat http://192.168.x.x (npm run dev -- --host)
// API ini tidak ada → status 'unsupported' dan UI menampilkan indikator kecil.
// Sistem melepas kunci saat tab disembunyikan, jadi diminta ulang saat kembali terlihat.

export type WakeLockStatus = 'active' | 'unsupported' | 'failed';

/**
 * Minta layar tetap menyala. `onStatus` dipanggil setiap status berubah.
 * Mengembalikan fungsi pelepas (panggil saat layar lagu ditutup).
 */
export function keepScreenOn(onStatus: (status: WakeLockStatus) => void): () => void {
  if (!('wakeLock' in navigator) || !window.isSecureContext) {
    onStatus('unsupported');
    return () => {};
  }

  let sentinel: WakeLockSentinel | null = null;
  let released = false;

  const request = async (): Promise<void> => {
    if (released || sentinel || document.visibilityState !== 'visible') return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (released) {
        void lock.release();
        return;
      }
      sentinel = lock;
      lock.addEventListener('release', () => {
        if (sentinel !== lock) return;
        sentinel = null;
        // Dilepas sistem saat lagu masih terlihat (mis. hemat baterai) → minta lagi; gagal → indikator.
        void request();
      });
      onStatus('active');
    } catch {
      // Mis. hemat baterai, izin ditolak, atau dokumen tidak aktif.
      onStatus('failed');
    }
  };

  const onVisibility = (): void => {
    if (document.visibilityState === 'visible') void request();
  };
  document.addEventListener('visibilitychange', onVisibility);
  void request();

  return () => {
    released = true;
    document.removeEventListener('visibilitychange', onVisibility);
    void sentinel?.release();
    sentinel = null;
  };
}
