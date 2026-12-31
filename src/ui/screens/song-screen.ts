// Tampilan lagu / mode panggung: transpose, Mode Mudah, ukuran font & Pas layar, auto-scroll,
// wake lock, ketuk lagu untuk sembunyikan kontrol (docs/05-UI-UX.md §3). Dipakai untuk lagu
// biasa (#/song/:id) dan lagu di dalam setlist (#/setlist/:id/play/:index, §4): bedanya hanya
// di mana kunci & level disimpan dan navigasi ◀ ▶ / swipe.
import { icon } from '../components/icons';
import { keyDifficulty } from '../../core/key-difficulty';
import { keyInfoText, keysOfMode, normalizeOffset, parseKey, transposeKey } from '../../core/keys';
import { parseSong } from '../../core/parser';
import { EASY_LEVELS, isEasyLevel, simplifySong } from '../../core/simplifier';
import type { EasyLevel, PlayedChord } from '../../core/simplifier';
import { transposeSong } from '../../core/transposer';
import { FONT_SIZE_RANGE } from '../../store/schema';
import { getStore } from '../../store/store';
import { openChordSheet } from '../components/chord-sheet';
import { h, option } from '../components/dom';
import { createKeySelect, updateKeyBadges } from '../components/key-select';
import { addLongPress } from '../components/long-press';
import { renderSong } from '../components/song-view';
import { openSpeedSheet } from '../components/speed-sheet';
import { showToast } from '../components/toast';
import { DEFAULT_CHAR_WIDTH_RATIO, FONT_STEP, fitFontSize, longestLineLength } from '../fit-font';
import { createAutoScroller } from '../platform/auto-scroll';
import { keepScreenOn } from '../platform/wake-lock';
import type { WakeLockStatus } from '../platform/wake-lock';
import type { Song } from '../../store/schema';
import { navigate } from '../router';
import type { Screen } from '../router';
import { onSwipe } from '../swipe';
import { EASY_LEVEL_LABELS, songTitle } from '../text';

/** Ketukan sesudah auto-scroll dihentikan oleh sentuhan tidak ikut menyembunyikan kontrol. */
const TOUCH_STOP_GRACE_MS = 700;

const WAKE_LOCK_MESSAGE: Readonly<Record<Exclude<WakeLockStatus, 'active'>, string>> = {
  unsupported: 'Layar bisa mati: fitur layar tetap menyala butuh HTTPS atau tidak didukung browser ini.',
  failed: 'Layar bisa mati: browser menolak permintaan layar tetap menyala (mis. mode hemat baterai).',
};

/** Navigasi lagu di dalam setlist. `null` = tidak ada lagu sebelum/sesudahnya. */
export interface SetlistNav {
  /** Posisi mulai dari 1. */
  position: number;
  total: number;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

export interface SongScreenContext {
  offset: number;
  level: EasyLevel;
  /** Simpan kunci (offset), bukan teks hasil transpose. */
  onOffsetChange: (offset: number) => void;
  onLevelChange: (level: EasyLevel) => void;
  back: { path: string; label: string };
  setlist?: SetlistNav;
}

/** Layar pesan sederhana + satu tombol (mis. lagu tidak ditemukan). */
export function messageScreen(text: string, button: { label: string; path: string }): Screen {
  const back = h('button', { class: 'btn btn-primary', text: button.label, attrs: { type: 'button' } });
  back.addEventListener('click', () => navigate(button.path));
  return {
    element: h('div', { class: 'screen' }, [
      h('main', { class: 'screen-body' }, [h('div', { class: 'message' }, [h('p', { text }), back])]),
    ]),
  };
}

function vibrate(): void {
  if ('vibrate' in navigator) navigator.vibrate(10);
}

export function renderSongScreen(song: Song, context: SongScreenContext): Screen {
  const store = getStore();
  store.markOpened(song.id);

  const original = parseKey(song.originalKey) ?? keysOfMode(false)[0];
  const lines = parseSong(song.content).lines; // diparse sekali; transpose dihitung saat tampil
  let offset = normalizeOffset(context.offset);
  let level: EasyLevel = context.level;
  const settings = store.getSettings();
  const showOriginal = settings.showOriginalChord;
  const fitToScreen = settings.fitToScreen;
  let fontSize = settings.fontSize;
  let scrollSpeed = settings.scrollSpeed;
  let longestLine = 0;
  let charWidthRatio = 0; // diukur sekali dari font lagu yang benar-benar dipakai
  const cache = new Map<string, PlayedChord>(); // hasil Mode Mudah per level|chord, selama layar terbuka
  let played = new Map<string, PlayedChord>();

  const backButton = h('button', {
    class: 'btn btn-ghost',
    attrs: { type: 'button', 'aria-label': context.back.label },
  }, [icon('back')]);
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
  const keySelect = createKeySelect(original, 'Pilih kunci');
  const fontDown = h('button', { class: 'btn', text: 'A−', attrs: { type: 'button', 'aria-label': 'Perkecil font' } });
  const fontUp = h('button', { class: 'btn', text: 'A+', attrs: { type: 'button', 'aria-label': 'Perbesar font' } });
  const playIcon = h('span', { class: 'play-icon', attrs: { 'aria-hidden': 'true' } });
  const playSpeed = h('span', { class: 'play-speed', attrs: { 'aria-hidden': 'true' } });
  const playButton = h('button', { class: 'btn play-button', attrs: { type: 'button' } }, [playIcon, playSpeed]);
  const wakeIndicator = h('button', {
    class: 'btn btn-ghost wake-indicator',
    attrs: { type: 'button', 'aria-label': 'Layar bisa mati', title: 'Layar bisa mati' },
  }, [icon('moon')]);
  wakeIndicator.hidden = true;
  const levelSelect = h(
    'select',
    { class: 'select', attrs: { 'aria-label': 'Level Mode Mudah' } },
    EASY_LEVELS.map((value) => option(value, EASY_LEVEL_LABELS[value])),
  );

  // Lencana ● / ●● / ●●● per kunci: dihitung ulang hanya saat level berubah (isi lagu tetap
  // selama layar ini terbuka), bukan setiap transpose.
  const updateBadges = (): void => updateKeyBadges(keySelect, original, keyDifficulty(lines, original, level, cache));

  // ---------- ukuran font & Pas layar ----------
  const measureCharWidth = (songEl: HTMLElement): number => {
    const probe = h('span', { class: 'song-probe', text: '0'.repeat(50) });
    songEl.append(probe);
    const ratio = probe.getBoundingClientRect().width / 50 / parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return Number.isFinite(ratio) && ratio > 0 ? ratio : 0;
  };

  const applyFont = (): void => {
    const songEl = body.querySelector<HTMLElement>('.song');
    if (!songEl) return;
    let size = fontSize;
    if (fitToScreen && body.isConnected) {
      if (charWidthRatio === 0) charWidthRatio = measureCharWidth(songEl);
      const style = getComputedStyle(songEl);
      const availableWidth = body.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      size = fitFontSize({
        userSize: fontSize,
        availableWidth,
        longestLine,
        charWidthRatio: charWidthRatio || DEFAULT_CHAR_WIDTH_RATIO,
      });
    }
    songEl.style.setProperty('--song-size', `${size}px`);
    fontDown.disabled = fontSize <= FONT_SIZE_RANGE.min;
    fontUp.disabled = fontSize >= FONT_SIZE_RANGE.max;
  };

  const setFontSize = (next: number): void => {
    fontSize = store.updateSettings({ fontSize: next }).fontSize;
    applyFont();
  };

  const render = (): void => {
    const target = transposeKey(original, offset);
    const simplified = simplifySong(transposeSong(lines, offset, target), level, cache);
    played = simplified.played;
    longestLine = longestLineLength(simplified.lines);
    body.replaceChildren(renderSong(simplified.lines, { interactive: true, showOriginal }));
    applyFont();
    info.textContent = keyInfoText(original, offset);
    keySelect.value = target.name;
    levelSelect.value = level;
  };

  const setOffset = (next: number): void => {
    offset = normalizeOffset(next);
    context.onOffsetChange(offset); // yang disimpan hanya offset, bukan teks hasil transpose
    vibrate();
    render();
  };

  backButton.addEventListener('click', () => navigate(context.back.path));
  downButton.addEventListener('click', () => setOffset(offset - 1));
  upButton.addEventListener('click', () => setOffset(offset + 1));
  keySelect.addEventListener('change', () => {
    const target = parseKey(keySelect.value);
    if (target) setOffset(target.root - original.root);
  });
  levelSelect.addEventListener('change', () => {
    if (!isEasyLevel(levelSelect.value)) return;
    level = levelSelect.value;
    context.onLevelChange(level);
    updateBadges();
    render();
  });
  fontDown.addEventListener('click', () => setFontSize(fontSize - FONT_STEP));
  fontUp.addEventListener('click', () => setFontSize(fontSize + FONT_STEP));

  // ---------- auto-scroll ----------
  let touchStoppedAt = -Infinity;
  const showPlayState = (running: boolean): void => {
    playIcon.replaceChildren(icon(running ? 'pause' : 'play'));
    playSpeed.textContent = String(scrollSpeed);
    playButton.setAttribute('aria-pressed', String(running));
    playButton.setAttribute(
      'aria-label',
      `${running ? 'Jeda' : 'Mulai'} auto-scroll, ${scrollSpeed} px per detik. Tahan untuk atur kecepatan.`,
    );
  };
  const scroller = createAutoScroller(body, {
    speed: scrollSpeed,
    onChange: (running, reason) => {
      if (reason === 'touch') touchStoppedAt = performance.now();
      showPlayState(running);
    },
  });
  const setScrollSpeed = (next: number): void => {
    scrollSpeed = next;
    scroller.setSpeed(next);
    showPlayState(scroller.running);
  };
  const playLongPress = addLongPress(playButton, () =>
    openSpeedSheet({
      speed: scrollSpeed,
      onInput: setScrollSpeed,
      onDone: (value) => setScrollSpeed(store.updateSettings({ scrollSpeed: value }).scrollSpeed),
    }),
  );
  playButton.addEventListener('click', () => {
    if (playLongPress.consumedClick()) return;
    if (scroller.running) scroller.stop('button');
    else if (!scroller.start()) showToast('Lagu sudah muat di layar, tidak perlu auto-scroll.');
  });
  showPlayState(false);

  // ---------- wake lock ----------
  let wakeStatus: WakeLockStatus = 'active';
  const releaseWakeLock = keepScreenOn((status) => {
    wakeStatus = status;
    wakeIndicator.hidden = status === 'active';
  });
  wakeIndicator.addEventListener('click', () => {
    if (wakeStatus !== 'active') showToast(WAKE_LOCK_MESSAGE[wakeStatus], 'warning');
  });

  // ---------- ketuk lagu ----------
  const screen = h('div', { class: 'screen viewer' });
  body.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('button[data-chord]') : null;
    if (button) {
      // Ketuk chord → bottom sheet diagram.
      const chord = button.dataset.chord;
      const result = chord === undefined ? undefined : played.get(chord);
      if (result) openChordSheet(result);
      return;
    }
    // Ketuk area lagu → sembunyikan/tampilkan bar atas & kontrol bawah.
    if (performance.now() - touchStoppedAt < TOUCH_STOP_GRACE_MS) return;
    if (window.getSelection()?.toString()) return; // sedang memilih teks
    screen.classList.toggle('is-immersive');
    applyFont();
  });

  // ---------- setlist: ◀ 2/8 ▶ dan swipe ----------
  const nav = context.setlist;
  const navButton = (name: 'back' | 'next', label: string, action: (() => void) | null): HTMLButtonElement => {
    const button = h('button', { class: 'btn btn-ghost setlist-nav', attrs: { type: 'button', 'aria-label': label } }, [
      icon(name),
    ]);
    button.disabled = action === null;
    button.addEventListener('click', () => action?.());
    return button;
  };
  const setlistControls = nav
    ? [
        navButton('back', 'Lagu sebelumnya', nav.onPrev),
        h('span', {
          class: 'setlist-position',
          text: `${nav.position}/${nav.total}`,
          attrs: { 'aria-label': `Lagu ${nav.position} dari ${nav.total}` },
        }),
        navButton('next', 'Lagu berikutnya', nav.onNext),
      ]
    : [];
  const removeSwipe = nav
    ? onSwipe(body, (direction) => {
        const action = direction === 'next' ? nav.onNext : nav.onPrev;
        if (action) {
          action();
          return;
        }
        vibrate();
        showToast(direction === 'next' ? 'Ini lagu terakhir di setlist.' : 'Ini lagu pertama di setlist.');
      })
    : () => {};

  // Lebar layar berubah (putar HP, kontrol disembunyikan) → hitung ulang Pas layar.
  const resizeObserver = new ResizeObserver(() => applyFont());
  resizeObserver.observe(body);

  updateBadges();
  render();

  screen.append(
    nav
      ? h('header', { class: 'topbar' }, [
          backButton,
          h('div', { class: 'topbar-heading' }, [h('h1', { class: 'topbar-title', text: songTitle(song) }), info]),
          ...setlistControls,
          wakeIndicator,
        ])
      : h('header', { class: 'topbar' }, [backButton, h('h1', { class: 'topbar-title', text: songTitle(song) }), info, wakeIndicator]),
    body,
    h('footer', { class: 'controls viewer-controls' }, [
      h('div', { class: 'controls-row transpose-controls' }, [downButton, keySelect, upButton]),
      h('div', { class: 'controls-row easy-controls' }, [levelSelect, fontDown, fontUp, playButton]),
    ]),
  );

  return {
    element: screen,
    destroy: () => {
      scroller.destroy();
      releaseWakeLock();
      removeSwipe();
      resizeObserver.disconnect();
    },
  };
}
