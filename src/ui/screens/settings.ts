// Layar pengaturan (docs/05-UI-UX.md §5). Setiap perubahan langsung disimpan.
// Export/import data menyusul di Fase 10.
import { version } from '../../../package.json';
import { EASY_LEVELS, isEasyLevel } from '../../core/simplifier';
import { FONT_SIZE_RANGE, SCROLL_SPEED_RANGE } from '../../store/schema';
import type { Settings } from '../../store/schema';
import { getStore } from '../../store/store';
import { h, option } from '../components/dom';
import { navigate } from '../router';
import type { Screen } from '../router';
import { warnIfStorageProblem } from '../storage-warning';
import { EASY_LEVEL_LABELS } from '../text';
import { applyTheme } from '../theme';

/** Langkah A−/A+ (px). Sama dengan tombol di tampilan lagu. */
export const FONT_STEP = 2;

const THEME_LABELS: Readonly<Record<Settings['theme'], string>> = { dark: 'Gelap', light: 'Terang' };

function row(label: string, hint: string | null, control: HTMLElement, labelFor?: string): HTMLElement {
  const text = h('div', { class: 'setting-text' }, [
    labelFor ? h('label', { class: 'setting-label', text: label, attrs: { for: labelFor } }) : h('span', { class: 'setting-label', text: label }),
    ...(hint ? [h('span', { class: 'setting-hint', text: hint })] : []),
  ]);
  return h('div', { class: 'setting-row' }, [text, control]);
}

function toggle(id: string, checked: boolean, onChange: (value: boolean) => void): HTMLInputElement {
  const input = h('input', { class: 'switch', attrs: { type: 'checkbox', id, role: 'switch' } });
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return input;
}

export function renderSettings(): Screen {
  const store = getStore();
  let settings = store.getSettings();

  const save = (patch: Partial<Settings>): void => {
    settings = store.updateSettings(patch);
    warnIfStorageProblem();
  };

  // ---------- ukuran font ----------
  const fontValue = h('output', { class: 'setting-value', attrs: { 'aria-live': 'polite' } });
  const fontDown = h('button', { class: 'btn', text: 'A−', attrs: { type: 'button', 'aria-label': 'Perkecil font' } });
  const fontUp = h('button', { class: 'btn', text: 'A+', attrs: { type: 'button', 'aria-label': 'Perbesar font' } });
  const showFont = (): void => {
    fontValue.textContent = `${settings.fontSize}px`;
    fontDown.disabled = settings.fontSize <= FONT_SIZE_RANGE.min;
    fontUp.disabled = settings.fontSize >= FONT_SIZE_RANGE.max;
  };
  fontDown.addEventListener('click', () => {
    save({ fontSize: settings.fontSize - FONT_STEP });
    showFont();
  });
  fontUp.addEventListener('click', () => {
    save({ fontSize: settings.fontSize + FONT_STEP });
    showFont();
  });
  showFont();

  // ---------- level default ----------
  const levelSelect = h(
    'select',
    { class: 'select', attrs: { id: 'setting-level' } },
    EASY_LEVELS.map((value) => option(value, EASY_LEVEL_LABELS[value], value === settings.defaultEasyLevel)),
  );
  levelSelect.addEventListener('change', () => {
    if (isEasyLevel(levelSelect.value)) save({ defaultEasyLevel: levelSelect.value });
  });

  // ---------- kecepatan auto-scroll ----------
  const speedValue = h('output', { class: 'setting-value', attrs: { for: 'setting-speed' } });
  const speedInput = h('input', {
    class: 'range',
    attrs: {
      type: 'range',
      id: 'setting-speed',
      min: String(SCROLL_SPEED_RANGE.min),
      max: String(SCROLL_SPEED_RANGE.max),
      step: '1',
    },
  });
  speedInput.value = String(settings.scrollSpeed);
  const showSpeed = (): void => {
    speedValue.textContent = `${speedInput.value} px/detik`;
  };
  speedInput.addEventListener('input', showSpeed);
  speedInput.addEventListener('change', () => save({ scrollSpeed: Number(speedInput.value) }));
  showSpeed();

  // ---------- tema ----------
  const themeSelect = h(
    'select',
    { class: 'select', attrs: { id: 'setting-theme' } },
    (['dark', 'light'] as const).map((value) => option(value, THEME_LABELS[value], value === settings.theme)),
  );
  themeSelect.addEventListener('change', () => {
    save({ theme: themeSelect.value === 'light' ? 'light' : 'dark' });
    applyTheme(settings.theme);
  });

  const backButton = h('button', {
    class: 'btn btn-ghost',
    text: '←',
    attrs: { type: 'button', 'aria-label': 'Kembali ke perpustakaan' },
  });
  backButton.addEventListener('click', () => navigate('/'));

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar' }, [backButton, h('h1', { class: 'topbar-title', text: 'Pengaturan' })]),
      h('main', { class: 'screen-body' }, [
        h('div', { class: 'settings' }, [
          h('h2', { class: 'settings-heading', text: 'Tampilan lagu' }),
          row('Ukuran font', 'Juga bisa diubah dengan A−/A+ saat lagu terbuka.', h('div', { class: 'stepper' }, [fontDown, fontValue, fontUp])),
          row(
            'Pas layar',
            'Font mengecil otomatis supaya baris terpanjang muat.',
            toggle('setting-fit', settings.fitToScreen, (value) => save({ fitToScreen: value })),
            'setting-fit',
          ),
          row(
            'Tampilkan chord asli',
            'Chord hasil transpose kecil di samping chord pengganti.',
            toggle('setting-original', settings.showOriginalChord, (value) => save({ showOriginalChord: value })),
            'setting-original',
          ),
          row('Tema', null, themeSelect, 'setting-theme'),
          h('h2', { class: 'settings-heading', text: 'Mode Mudah & auto-scroll' }),
          row('Level Mode Mudah default', 'Untuk lagu yang baru ditambahkan.', levelSelect, 'setting-level'),
          h('div', { class: 'setting-row is-stacked' }, [
            h('div', { class: 'setting-text' }, [
              h('label', { class: 'setting-label', text: 'Kecepatan auto-scroll', attrs: { for: 'setting-speed' } }),
              speedValue,
            ]),
            speedInput,
          ]),
          h('p', { class: 'settings-version', text: `Chord Transposer versi ${version}` }),
        ]),
      ]),
    ]),
  };
}
