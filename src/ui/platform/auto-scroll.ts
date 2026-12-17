// Auto-scroll dengan requestAnimationFrame (docs/05-UI-UX.md §3).
// Berhenti otomatis saat layar disentuh / di-scroll manual / sampai bawah; lanjut hanya lewat tombol.

/** Frame lebih lama dari ini dianggap jeda (tab tersembunyi, HP sibuk) supaya tidak melompat. */
export const MAX_FRAME_MS = 100;

/** Jarak scroll (px) untuk satu frame. */
export function scrollStep(speedPxPerSecond: number, frameMs: number): number {
  const ms = Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
  return (Math.max(speedPxPerSecond, 0) * ms) / 1000;
}

export type StopReason = 'button' | 'touch' | 'manual-scroll' | 'end';

export interface AutoScroller {
  readonly running: boolean;
  /** `false` kalau tidak ada yang bisa di-scroll (lagu sudah muat di layar). */
  start(): boolean;
  stop(reason?: StopReason): void;
  setSpeed(pxPerSecond: number): void;
  /** Lepas semua listener (saat layar ditutup). */
  destroy(): void;
}

export interface AutoScrollOptions {
  speed: number;
  onChange?: (running: boolean, reason?: StopReason) => void;
}

/** Selisih scrollTop yang dianggap "digeser pengguna", bukan pembulatan. */
const MANUAL_SCROLL_PX = 3;

export function createAutoScroller(element: HTMLElement, options: AutoScrollOptions): AutoScroller {
  let speed = options.speed;
  let running = false;
  let frame = 0;
  let lastTime = 0;
  let position = 0; // posisi pecahan; scrollTop dibulatkan browser

  const atEnd = (): boolean => element.scrollTop + element.clientHeight >= element.scrollHeight - 1;

  const tick = (time: number): void => {
    if (!running) return;
    if (lastTime !== 0) {
      if (Math.abs(element.scrollTop - Math.round(position)) > MANUAL_SCROLL_PX) {
        stop('manual-scroll');
        return;
      }
      position += scrollStep(speed, time - lastTime);
      element.scrollTop = position;
      if (atEnd()) {
        stop('end');
        return;
      }
    }
    lastTime = time;
    frame = requestAnimationFrame(tick);
  };

  function start(): boolean {
    if (running) return true;
    if (element.scrollHeight <= element.clientHeight + 1) return false;
    if (atEnd()) element.scrollTop = 0; // sudah di bawah → mulai lagi dari atas
    running = true;
    lastTime = 0;
    position = element.scrollTop;
    frame = requestAnimationFrame(tick);
    options.onChange?.(true);
    return true;
  }

  function stop(reason: StopReason = 'button'): void {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frame);
    options.onChange?.(false, reason);
  }

  const onTouch = (): void => stop('touch');
  const onKey = (event: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop('manual-scroll');
  };
  element.addEventListener('pointerdown', onTouch);
  element.addEventListener('wheel', onTouch, { passive: true });
  element.addEventListener('keydown', onKey);

  return {
    get running() {
      return running;
    },
    start,
    stop,
    setSpeed(next) {
      speed = next;
    },
    destroy() {
      stop('button');
      element.removeEventListener('pointerdown', onTouch);
      element.removeEventListener('wheel', onTouch);
      element.removeEventListener('keydown', onKey);
    },
  };
}
