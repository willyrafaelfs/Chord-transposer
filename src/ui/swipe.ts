// Geser kiri/kanan untuk pindah lagu di mode panggung setlist (docs/05-UI-UX.md §4).

export const SWIPE_MIN_PX = 80;

export type SwipeDirection = 'next' | 'prev';

export interface ScrollEdges {
  /** Area lagu sudah di paling kiri (tidak bisa digeser ke kanan lagi). */
  atLeftEdge: boolean;
  /** Area lagu sudah di paling kanan. */
  atRightEdge: boolean;
}

/**
 * Arah swipe dari pergeseran jari. Geser ke kiri → lagu berikutnya, ke kanan → sebelumnya.
 * Bukan swipe kalau gerakan lebih banyak vertikal (scroll), ≤ 80px, atau baris panjang
 * masih bisa digeser horizontal ke arah itu.
 */
export function swipeDirection(dx: number, dy: number, edges: ScrollEdges): SwipeDirection | null {
  if (Math.abs(dx) <= SWIPE_MIN_PX || Math.abs(dx) < 2 * Math.abs(dy)) return null;
  if (dx < 0) return edges.atRightEdge ? 'next' : null;
  return edges.atLeftEdge ? 'prev' : null;
}

/** Gerakan horizontal sejauh ini (px) sudah dianggap niat swipe, bukan scroll. */
const SWIPE_INTENT_PX = 10;

/**
 * Apakah aksi bawaan browser untuk gerakan ini perlu ditahan: gerakan jelas horizontal dan
 * area lagu tidak bisa digeser ke arah itu (kalau tidak ditahan, browser bisa menjalankan
 * gestur "kembali" dan meninggalkan setlist).
 */
export function shouldBlockBrowserSwipe(dx: number, dy: number, edges: ScrollEdges): boolean {
  if (Math.abs(dx) <= SWIPE_INTENT_PX || Math.abs(dx) < 2 * Math.abs(dy)) return false;
  return dx < 0 ? edges.atRightEdge : edges.atLeftEdge;
}

/** Pasang deteksi swipe (sentuhan saja) pada area lagu. Mengembalikan fungsi pelepas. */
export function onSwipe(element: HTMLElement, handler: (direction: SwipeDirection) => void): () => void {
  let start: { x: number; y: number } | null = null;
  const edges = (): ScrollEdges => ({
    atLeftEdge: element.scrollLeft <= 1,
    atRightEdge: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
  });
  const onStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    start = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!start || !touch || !event.cancelable) return;
    if (shouldBlockBrowserSwipe(touch.clientX - start.x, touch.clientY - start.y, edges())) event.preventDefault();
  };
  const onEnd = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const direction = swipeDirection(touch.clientX - start.x, touch.clientY - start.y, edges());
    start = null;
    if (direction) handler(direction);
  };
  element.addEventListener('touchstart', onStart, { passive: true });
  element.addEventListener('touchmove', onMove, { passive: false });
  element.addEventListener('touchend', onEnd, { passive: true });
  return () => {
    element.removeEventListener('touchstart', onStart);
    element.removeEventListener('touchmove', onMove);
    element.removeEventListener('touchend', onEnd);
  };
}
