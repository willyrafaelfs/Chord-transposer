// Gestur tahan lama untuk sentuh & mouse, dipakai beberapa layar.

const LONG_PRESS_MS = 500;
const LONG_PRESS_MOVE_PX = 10;

/**
 * Tahan lama (500ms, atau klik kanan / menu konteks) → `onLongPress`.
 * Panggil `consumedClick()` di handler click: `true` kalau click itu sisa dari tahan lama (abaikan).
 */
export function addLongPress(target: HTMLElement, onLongPress: () => void): { consumedClick: () => boolean } {
  let timer: number | undefined;
  let fired = false;
  let start = { x: 0, y: 0 };

  const cancel = (): void => window.clearTimeout(timer);
  target.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    fired = false;
    start = { x: event.clientX, y: event.clientY };
    timer = window.setTimeout(() => {
      fired = true;
      if ('vibrate' in navigator) navigator.vibrate(15);
      onLongPress();
    }, LONG_PRESS_MS);
  });
  target.addEventListener('pointermove', (event) => {
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > LONG_PRESS_MOVE_PX) cancel();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
    target.addEventListener(type, cancel);
  }
  // Menu bawaan browser saat tahan lama / klik kanan diganti menu sendiri.
  target.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (!fired) {
      cancel();
      fired = true;
      onLongPress();
    }
  });

  return {
    consumedClick: () => {
      const wasLongPress = fired;
      fired = false;
      return wasLongPress;
    },
  };
}
