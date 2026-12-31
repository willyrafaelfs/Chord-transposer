// Layar daftar setlist (#/setlists) dan edit setlist (#/setlist/:id). Lihat docs/05-UI-UX.md §4.
// Kunci & level per item disimpan ke item setlist, bukan ke lagu.
import { icon } from '../components/icons';
import { keyDifficulty } from '../../core/key-difficulty';
import { keysOfMode, normalizeOffset, parseKey, transposeKey } from '../../core/keys';
import { parseSong } from '../../core/parser';
import { EASY_LEVELS, isEasyLevel } from '../../core/simplifier';
import type { PlayedChord } from '../../core/simplifier';
import type { Setlist, SetlistItem } from '../../store/schema';
import { getStore } from '../../store/store';
import { confirmDialog } from '../components/dialog';
import { h, option } from '../components/dom';
import { createKeySelect, updateKeyBadges } from '../components/key-select';
import { openSongPicker } from '../components/song-picker';
import { showToast } from '../components/toast';
import { navigate } from '../router';
import type { RouteParams, Screen } from '../router';
import { warnIfStorageProblem } from '../storage-warning';
import {
  EASY_LEVEL_LABELS,
  formatSetlistDate,
  localDateString,
  setlistName,
  songCountText,
  songTitle,
} from '../text';
import { messageScreen } from './song-screen';

const LIST_PATH = '/setlists';
const NAME_SAVE_DELAY_MS = 400;

export const setlistPath = (id: string): string => `/setlist/${encodeURIComponent(id)}`;
export const setlistPlayPath = (id: string, index: number): string => `${setlistPath(id)}/play/${index}`;

function backButton(label: string, path: string): HTMLButtonElement {
  const button = h('button', { class: 'btn btn-ghost', attrs: { type: 'button', 'aria-label': label } }, [icon('back')]);
  button.addEventListener('click', () => navigate(path));
  return button;
}

function createAndOpenSetlist(): void {
  const setlist = getStore().createSetlist({ name: '', date: localDateString(new Date()) });
  warnIfStorageProblem();
  navigate(setlistPath(setlist.id));
}

// ---------- daftar setlist ----------

function setlistRow(setlist: Setlist): HTMLElement {
  const meta = [setlist.date ? formatSetlistDate(setlist.date) : null, songCountText(setlist.items.length)]
    .filter((part) => part !== null)
    .join(' · ');
  const row = h('button', { class: 'song-row-main', attrs: { type: 'button' } }, [
    h('span', { class: 'song-row-text' }, [
      h('span', { class: 'song-row-title', text: setlistName(setlist) }),
      h('span', { class: 'song-row-artist', text: meta }),
    ]),
  ]);
  row.addEventListener('click', () => navigate(setlistPath(setlist.id)));
  return h('li', { class: 'song-row' }, [row]);
}

export function renderSetlists(): Screen {
  const setlists = getStore().listSetlists();

  const addButton = h('button', { class: 'fab', text: '+', attrs: { type: 'button', 'aria-label': 'Buat setlist' } });
  addButton.addEventListener('click', createAndOpenSetlist);

  let content: HTMLElement;
  if (setlists.length === 0) {
    const create = h('button', { class: 'btn btn-primary', text: 'Buat setlist', attrs: { type: 'button' } });
    create.addEventListener('click', createAndOpenSetlist);
    content = h('div', { class: 'message' }, [
      h('p', { text: 'Belum ada setlist. Buat setlist untuk acara berikutnya, lalu isi dengan lagu-lagu berurutan.' }),
      create,
    ]);
  } else {
    content = h('ul', { class: 'song-list' }, setlists.map(setlistRow));
  }

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar' }, [
        backButton('Kembali ke perpustakaan', '/'),
        h('h1', { class: 'topbar-title', text: 'Setlist' }),
      ]),
      h('main', { class: 'screen-body library-body' }, [content]),
      addButton,
    ]),
  };
}

// ---------- edit setlist ----------

export function renderSetlistEditor(params: RouteParams): Screen {
  const store = getStore();
  const id = params.id;
  const initial = store.getSetlist(id);
  if (!initial) return messageScreen('Setlist tidak ditemukan.', { label: 'Ke daftar setlist', path: LIST_PATH });

  // Hasil Mode Mudah per level|chord, per lagu, selama layar terbuka (untuk lencana kunci).
  const badgeCaches = new Map<string, Map<string, PlayedChord>>();

  const nameInput = h('input', {
    class: 'input',
    attrs: { type: 'text', name: 'name', autocomplete: 'off', placeholder: 'Mis. Ibadah Minggu, Nikahan Rina' },
  });
  nameInput.value = initial.name;
  const dateInput = h('input', { class: 'input', attrs: { type: 'date', name: 'date' } });
  dateInput.value = initial.date ?? '';

  let nameTimer: number | undefined;
  const saveDetails = (): void => {
    window.clearTimeout(nameTimer);
    nameTimer = undefined;
    const current = store.getSetlist(id);
    if (!current) return;
    if (current.name === nameInput.value.trim() && (current.date ?? '') === dateInput.value) return;
    store.updateSetlist(id, { name: nameInput.value, date: dateInput.value });
    warnIfStorageProblem();
  };
  nameInput.addEventListener('input', () => {
    window.clearTimeout(nameTimer);
    nameTimer = window.setTimeout(saveDetails, NAME_SAVE_DELAY_MS);
  });
  nameInput.addEventListener('change', saveDetails);
  dateInput.addEventListener('change', saveDetails);

  const startButton = h('button', { class: 'btn btn-primary', text: 'Mulai', attrs: { type: 'button' } });
  startButton.addEventListener('click', () => {
    saveDetails();
    navigate(setlistPlayPath(id, 0));
  });

  const heading = h('h2', { class: 'setlist-heading' });
  const addSongButton = h('button', { class: 'btn', text: '+ Tambah lagu', attrs: { type: 'button' } });
  const list = h('ol', { class: 'setlist-items' });

  /** Fokus dipindah ke tombol yang sama di posisi baru setelah daftar digambar ulang. */
  const focusItemControl = (index: number, selector: string): void => {
    const row = list.querySelector(`[data-index="${index}"]`);
    const target = row?.querySelector<HTMLElement>(selector);
    (target && !(target as HTMLButtonElement).disabled ? target : row?.querySelector<HTMLElement>('.setlist-item-title'))?.focus();
  };

  const itemRow = (item: SetlistItem, index: number, total: number): HTMLElement | null => {
    const song = store.getSong(item.songId);
    if (!song) return null;
    const original = parseKey(song.originalKey) ?? keysOfMode(false)[0];

    const title = h('button', { class: 'setlist-item-title', attrs: { type: 'button' } }, [
      h('span', { class: 'song-row-title', text: songTitle(song) }),
      ...(song.artist ? [h('span', { class: 'song-row-artist', text: song.artist })] : []),
    ]);
    title.setAttribute('aria-label', `Mainkan ${songTitle(song)} (lagu ${index + 1})`);
    title.addEventListener('click', () => {
      saveDetails();
      navigate(setlistPlayPath(id, index));
    });

    const iconButton = (name: 'up' | 'down' | 'close', cls: string, label: string, disabled: boolean, action: () => void): HTMLButtonElement => {
      const button = h('button', { class: `btn btn-ghost ${cls}`, attrs: { type: 'button', 'aria-label': label } }, [
        icon(name),
      ]);
      button.disabled = disabled;
      button.addEventListener('click', action);
      return button;
    };
    const name = songTitle(song);
    const up = iconButton('up', 'move-up', `Naikkan ${name}`, index === 0, () => {
      if (store.moveSetlistItem(id, index, -1)) {
        renderItems();
        focusItemControl(index - 1, '.move-up');
      }
    });
    const down = iconButton('down', 'move-down', `Turunkan ${name}`, index === total - 1, () => {
      if (store.moveSetlistItem(id, index, 1)) {
        renderItems();
        focusItemControl(index + 1, '.move-down');
      }
    });
    const remove = iconButton('close', 'remove', `Hapus ${name} dari setlist`, false, () => {
      if (!store.removeSetlistItem(id, index)) return;
      renderItems();
      focusItemControl(Math.min(index, total - 2), '.remove');
      showToast(`${name} dihapus dari setlist.`);
    });

    // Kunci & level item ini (disimpan ke item, bukan ke lagu).
    const keySelect = createKeySelect(original, `Kunci untuk ${name}`);
    const levelSelect = h(
      'select',
      { class: 'select', attrs: { 'aria-label': `Level Mode Mudah untuk ${name}` } },
      EASY_LEVELS.map((value) => option(value, EASY_LEVEL_LABELS[value])),
    );
    let cache = badgeCaches.get(song.id);
    if (!cache) {
      cache = new Map();
      badgeCaches.set(song.id, cache);
    }
    const lines = parseSong(song.content).lines;
    const songCache = cache;
    const showBadges = (level: SetlistItem['easyLevel']): void =>
      updateKeyBadges(keySelect, original, keyDifficulty(lines, original, level, songCache));
    showBadges(item.easyLevel);
    keySelect.value = transposeKey(original, item.offset).name;
    levelSelect.value = item.easyLevel;
    keySelect.addEventListener('change', () => {
      const target = parseKey(keySelect.value);
      if (target) store.setSetlistItemOffset(id, index, normalizeOffset(target.root - original.root));
    });
    levelSelect.addEventListener('change', () => {
      if (!isEasyLevel(levelSelect.value)) return;
      store.setSetlistItemEasyLevel(id, index, levelSelect.value);
      showBadges(levelSelect.value);
    });

    const row = h('li', { class: 'setlist-item' }, [
      h('div', { class: 'setlist-item-head' }, [
        h('span', { class: 'setlist-item-no', text: String(index + 1), attrs: { 'aria-hidden': 'true' } }),
        title,
        up,
        down,
        remove,
      ]),
      h('div', { class: 'setlist-item-controls' }, [keySelect, levelSelect]),
    ]);
    row.dataset.index = String(index);
    return row;
  };

  function renderItems(): void {
    const setlist = store.getSetlist(id);
    const items = setlist?.items ?? [];
    heading.textContent = `Lagu (${items.length})`;
    startButton.disabled = items.length === 0;
    const rows = items.map((item, index) => itemRow(item, index, items.length)).filter((row) => row !== null);
    list.replaceChildren(...rows);
    if (rows.length === 0) {
      list.append(h('li', { class: 'setlist-empty', text: 'Belum ada lagu. Ketuk "+ Tambah lagu" untuk mengisi setlist.' }));
    }
    warnIfStorageProblem();
  }

  addSongButton.addEventListener('click', () => {
    openSongPicker({
      listSongs: (query) => store.listSongs(query),
      onPick: (song) => store.addSetlistItem(id, song.id),
      onClose: renderItems,
    });
  });

  const deleteButton = h('button', { class: 'btn btn-danger', text: 'Hapus setlist', attrs: { type: 'button' } });
  deleteButton.addEventListener('click', () => {
    void confirmDialog({
      title: 'Hapus setlist?',
      message: `"${setlistName({ name: nameInput.value })}" akan dihapus. Lagu-lagunya tetap ada di perpustakaan.`,
      confirmText: 'Hapus',
      danger: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      window.clearTimeout(nameTimer);
      nameTimer = undefined;
      store.deleteSetlist(id);
      warnIfStorageProblem();
      showToast('Setlist dihapus.');
      navigate(LIST_PATH);
    });
  });

  renderItems();

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar' }, [
        backButton('Kembali ke daftar setlist', LIST_PATH),
        h('h1', { class: 'topbar-title', text: 'Edit setlist' }),
        startButton,
      ]),
      h('main', { class: 'screen-body' }, [
        h('div', { class: 'editor-form setlist-form' }, [
          h('label', { class: 'field' }, [h('span', { class: 'field-label', text: 'Nama setlist' }), nameInput]),
          h('label', { class: 'field' }, [h('span', { class: 'field-label', text: 'Tanggal (opsional)' }), dateInput]),
          h('div', { class: 'setlist-items-head' }, [heading, addSongButton]),
          list,
          h('div', { class: 'setlist-danger' }, [deleteButton]),
        ]),
      ]),
    ]),
    destroy: () => {
      if (nameTimer !== undefined) saveDetails();
    },
  };
}
