// Layar tampilan lagu + kontrol transpose & Mode Mudah. Lihat docs/05-UI-UX.md §3.
// Belum ada auto-scroll & wake lock (Fase 8).
import { keyDifficulty } from '../../core/key-difficulty';
import { keyInfoText, keysOfMode, normalizeOffset, parseKey, transposeKey } from '../../core/keys';
import type { KeyInfo } from '../../core/keys';
import { parseSong } from '../../core/parser';
import { EASY_LEVELS, simplifySong } from '../../core/simplifier';
import type { EasyLevel, PlayedChord } from '../../core/simplifier';
import { transposeSong } from '../../core/transposer';
import { getStore } from '../../store/store';
import { openChordSheet } from '../components/chord-sheet';
import { h, option } from '../components/dom';
import { renderSong } from '../components/song-view';
import { navigate } from '../router';
import type { RouteParams, Screen } from '../router';
import { difficultyDots, difficultyWord, songTitle } from '../text';

const LIBRARY_PATH = '/';

function messageScreen(text: string): Screen {
  const back = h('button', { class: 'btn btn-primary', text: 'Ke perpustakaan', attrs: { type: 'button' } });
  back.addEventListener('click', () => navigate(LIBRARY_PATH));
  return {
    element: h('div', { class: 'screen' }, [
      h('main', { class: 'screen-body' }, [h('div', { class: 'message' }, [h('p', { text }), back])]),
    ]),
  };
}

function keyOptions(original: KeyInfo): HTMLOptionElement[] {
  return keysOfMode(original.minor).map((key) => option(key.name, key.name));
}

const LEVEL_LABELS: Readonly<Record<EasyLevel, string>> = {
  original: 'Asli',
  simple: 'Sederhana',
  easiest: 'Paling mudah',
};

function isEasyLevel(value: string): value is EasyLevel {
  return (EASY_LEVELS as readonly string[]).includes(value);
}

function vibrate(): void {
  if ('vibrate' in navigator) navigator.vibrate(10);
}

export function renderViewer(params: RouteParams): Screen {
  const store = getStore();
  const song = store.getSong(params.id);
  if (!song) return messageScreen('Lagu tidak ditemukan.');
  store.markOpened(song.id);

  const original = parseKey(song.originalKey) ?? keysOfMode(false)[0];
  const lines = parseSong(song.content).lines; // diparse sekali; transpose dihitung saat tampil
  let offset = normalizeOffset(song.lastOffset);
  let level: EasyLevel = song.lastEasyLevel;
  const showOriginal = store.getSettings().showOriginalChord;
  const cache = new Map<string, PlayedChord>(); // hasil Mode Mudah per level|chord, selama layar terbuka
  let played = new Map<string, PlayedChord>();

  const backButton = h('button', {
    class: 'btn btn-ghost',
    text: '←',
    attrs: { type: 'button', 'aria-label': 'Kembali ke perpustakaan' },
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
  const levelSelect = h(
    'select',
    { class: 'select', attrs: { 'aria-label': 'Level Mode Mudah' } },
    EASY_LEVELS.map((value) => option(value, LEVEL_LABELS[value])),
  );

  // Lencana ● / ●● / ●●● per kunci: dihitung ulang hanya saat level berubah (isi lagu tetap
  // selama layar ini terbuka), bukan setiap transpose.
  const updateBadges = (): void => {
    const badges = keyDifficulty(lines, original, level, cache);
    for (const opt of keySelect.options) {
      const difficulty = badges.get(opt.value) ?? 3;
      const isOriginal = parseKey(opt.value)?.root === original.root;
      opt.textContent = `${opt.value}  ${difficultyDots(difficulty)}${isOriginal ? '  (asli)' : ''}`;
      opt.setAttribute('aria-label', `${opt.value}, ${difficultyWord(difficulty)}${isOriginal ? ', kunci asli' : ''}`);
    }
  };

  const render = (): void => {
    const target = transposeKey(original, offset);
    const simplified = simplifySong(transposeSong(lines, offset, target), level, cache);
    played = simplified.played;
    body.replaceChildren(renderSong(simplified.lines, { interactive: true, showOriginal }));
    info.textContent = keyInfoText(original, offset);
    keySelect.value = target.name;
    levelSelect.value = level;
  };

  const setOffset = (next: number): void => {
    offset = normalizeOffset(next);
    store.setLastOffset(song.id, offset); // yang disimpan hanya offset, bukan teks hasil transpose
    vibrate();
    render();
  };

  backButton.addEventListener('click', () => navigate(LIBRARY_PATH));
  downButton.addEventListener('click', () => setOffset(offset - 1));
  upButton.addEventListener('click', () => setOffset(offset + 1));
  keySelect.addEventListener('change', () => {
    const target = parseKey(keySelect.value);
    if (target) setOffset(target.root - original.root);
  });
  levelSelect.addEventListener('change', () => {
    if (!isEasyLevel(levelSelect.value)) return;
    level = levelSelect.value;
    store.setLastEasyLevel(song.id, level);
    updateBadges();
    render();
  });
  // Ketuk chord → bottom sheet diagram.
  body.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('button[data-chord]') : null;
    const chord = button?.dataset.chord;
    const result = chord === undefined ? undefined : played.get(chord);
    if (result) openChordSheet(result);
  });

  updateBadges();
  render();

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar' }, [
        backButton,
        h('h1', { class: 'topbar-title', text: songTitle(song) }),
        info,
      ]),
      body,
      h('footer', { class: 'controls viewer-controls' }, [
        h('div', { class: 'controls-row transpose-controls' }, [downButton, keySelect, upButton]),
        h('div', { class: 'controls-row easy-controls' }, [levelSelect]),
      ]),
    ]),
  };
}
