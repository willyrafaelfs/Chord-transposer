// Bottom sheet slider kecepatan auto-scroll (5–80 px/detik). Dibuka dengan menahan tombol ▶.
import { SCROLL_SPEED_RANGE } from '../../store/schema';
import { openDialog } from './dialog';
import { h } from './dom';

export interface SpeedSheetOptions {
  speed: number;
  /** Dipanggil terus saat slider digeser (auto-scroll langsung ikut berubah). */
  onInput: (speed: number) => void;
  /** Dipanggil sekali saat sheet ditutup, dengan nilai akhir. */
  onDone: (speed: number) => void;
}

export function openSpeedSheet(options: SpeedSheetOptions): void {
  const value = h('output', { class: 'speed-value', attrs: { for: 'speed-range' } });
  const range = h('input', {
    class: 'range',
    attrs: {
      type: 'range',
      id: 'speed-range',
      min: String(SCROLL_SPEED_RANGE.min),
      max: String(SCROLL_SPEED_RANGE.max),
      step: '1',
      'aria-label': 'Kecepatan auto-scroll',
    },
  });
  range.value = String(options.speed);
  const show = (): void => {
    value.textContent = `${range.value} px/detik`;
  };
  range.addEventListener('input', () => {
    show();
    options.onInput(Number(range.value));
  });
  show();

  const done = h('button', { class: 'btn sheet-action', text: 'Selesai', attrs: { value: '', autofocus: '' } });
  const dialog = h('dialog', { class: 'dialog sheet', attrs: { 'aria-label': 'Kecepatan auto-scroll' } }, [
    h('form', { class: 'dialog-box sheet-box', attrs: { method: 'dialog' } }, [
      h('div', { class: 'speed-head' }, [h('p', { class: 'sheet-title', text: 'Kecepatan auto-scroll' }), value]),
      h('div', { class: 'speed-scale' }, [
        h('span', { text: 'Lambat' }),
        range,
        h('span', { text: 'Cepat' }),
      ]),
      done,
    ]),
  ]);
  openDialog(dialog, () => options.onDone(Number(range.value)));
}
