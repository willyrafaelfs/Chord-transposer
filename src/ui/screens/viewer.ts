// Layar tampilan lagu + kontrol transpose. Lihat docs/05-UI-UX.md §3.
// Fase 3: belum ada Mode Mudah, auto-scroll, wake lock, atau penyimpanan.
import { keyInfoText, keysOfMode, normalizeOffset, parseKey, transposeKey } from '../../core/keys';
import type { KeyInfo } from '../../core/keys';
import { parseSong } from '../../core/parser';
import { transposeSong } from '../../core/transposer';
import { h, option } from '../components/dom';
import { renderSong } from '../components/song-view';
import { DRAFT_ID, getDraft, updateDraft } from '../draft';
import { navigate } from '../router';
import type { RouteParams, Screen } from '../router';

const EDITOR_PATH = '/song/new';

function messageScreen(text: string): Screen {
  const back = h('button', { class: 'btn btn-primary', text: 'Buka editor', attrs: { type: 'button' } });
  back.addEventListener('click', () => navigate(EDITOR_PATH));
  return {
    element: h('div', { class: 'screen' }, [
      h('main', { class: 'screen-body' }, [h('div', { class: 'message' }, [h('p', { text }), back])]),
    ]),
  };
}

function keyOptions(original: KeyInfo): HTMLOptionElement[] {
  return keysOfMode(original.minor).map((key) =>
    option(key.name, key.root === original.root ? `${key.name} (asli)` : key.name),
  );
}

function vibrate(): void {
  if ('vibrate' in navigator) navigator.vibrate(10);
}

export function renderViewer(params: RouteParams): Screen {
  if (params.id !== DRAFT_ID) return messageScreen('Lagu tidak ditemukan.');

  const draft = getDraft();
  if (draft.content.trim() === '') return messageScreen('Belum ada lagu. Tempel lirik + chord di editor.');

  const original = parseKey(draft.originalKey) ?? keysOfMode(false)[0];
  const lines = parseSong(draft.content).lines; // diparse sekali; transpose dihitung saat tampil
  let offset = normalizeOffset(draft.offset);

  const backButton = h('button', {
    class: 'btn btn-ghost',
    text: '←',
    attrs: { type: 'button', 'aria-label': 'Kembali ke editor' },
  });
  const info = h('span', { class: 'key-info', attrs: { 'aria-live': 'polite' } });
  const body = h('main', { class: 'screen-body' });

  const downButton = h('button', {
    class: 'btn',
    text: '−½',
    attrs: { type: 'button', 'aria-label': 'Turunkan setengah nada' },
  });
  const upButton = h('button', {
    class: 'btn',
    text: '+½',
    attrs: { type: 'button', 'aria-label': 'Naikkan setengah nada' },
  });
  const keySelect = h('select', { class: 'select', attrs: { 'aria-label': 'Pilih kunci' } }, keyOptions(original));

  const render = (): void => {
    const target = transposeKey(original, offset);
    body.replaceChildren(renderSong(transposeSong(lines, offset, target)));
    info.textContent = keyInfoText(original, offset);
    keySelect.value = target.name;
  };

  const setOffset = (next: number): void => {
    offset = normalizeOffset(next);
    updateDraft({ offset });
    vibrate();
    render();
  };

  backButton.addEventListener('click', () => navigate(EDITOR_PATH));
  downButton.addEventListener('click', () => setOffset(offset - 1));
  upButton.addEventListener('click', () => setOffset(offset + 1));
  keySelect.addEventListener('change', () => {
    const target = parseKey(keySelect.value);
    if (target) setOffset(target.root - original.root);
  });

  render();

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar' }, [
        backButton,
        h('h1', { class: 'topbar-title', text: draft.title.trim() || 'Tanpa judul' }),
        info,
      ]),
      body,
      h('footer', { class: 'controls transpose-controls' }, [downButton, keySelect, upButton]),
    ]),
  };
}
