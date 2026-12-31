// Layar perpustakaan: daftar lagu + cari. Lihat docs/05-UI-UX.md §1.
import { icon } from '../components/icons';
import type { Song } from '../../store/schema';
import { getStore } from '../../store/store';
import { actionSheet, confirmDialog } from '../components/dialog';
import { h } from '../components/dom';
import { addLongPress } from '../components/long-press';
import { showToast } from '../components/toast';
import { navigate } from '../router';
import type { Screen } from '../router';
import { SAMPLE_SONG } from '../sample-song';
import { SAVE_FAILED_MESSAGE, songTitle } from '../text';


async function deleteSong(song: Song, onDeleted: () => void): Promise<void> {
  const ok = await confirmDialog({
    title: 'Hapus lagu?',
    message: `“${songTitle(song)}” akan dihapus dari perpustakaan. Tindakan ini tidak bisa dibatalkan.`,
    confirmText: 'Hapus',
    danger: true,
  });
  if (!ok) return;
  getStore().deleteSong(song.id);
  onDeleted();
  showToast('Lagu dihapus.');
}

function openSongMenu(song: Song, onDeleted: () => void): void {
  actionSheet(songTitle(song), [
    { label: 'Edit', onSelect: () => navigate(`/song/${encodeURIComponent(song.id)}/edit`) },
    { label: 'Hapus', danger: true, onSelect: () => void deleteSong(song, onDeleted) },
  ]);
}

function songRow(song: Song, onDeleted: () => void): HTMLElement {
  const title = songTitle(song);
  const main = h('button', { class: 'song-row-main', attrs: { type: 'button' } }, [
    h('span', { class: 'song-row-text' }, [
      h('span', { class: 'song-row-title', text: title }),
      ...(song.artist ? [h('span', { class: 'song-row-artist', text: song.artist })] : []),
    ]),
    h('span', { class: 'song-row-key', text: song.originalKey, attrs: { 'aria-label': `Kunci ${song.originalKey}` } }),
  ]);
  const longPress = addLongPress(main, () => openSongMenu(song, onDeleted));
  main.addEventListener('click', (event) => {
    if (longPress.consumedClick()) {
      event.preventDefault();
      return;
    }
    navigate(`/song/${encodeURIComponent(song.id)}`);
  });

  const menu = h('button', {
    class: 'btn btn-ghost song-row-menu',
    attrs: { type: 'button', 'aria-label': `Menu untuk ${title}` },
  }, [icon('more')]);
  menu.addEventListener('click', () => openSongMenu(song, onDeleted));

  return h('li', { class: 'song-row' }, [main, menu]);
}

function emptyLibrary(onChange: () => void): HTMLElement {
  const add = h('button', { class: 'btn btn-primary', text: 'Tambah lagu', attrs: { type: 'button' } });
  add.addEventListener('click', () => navigate('/song/new'));
  const sample = h('button', { class: 'btn', text: 'Tambah lagu contoh', attrs: { type: 'button' } });
  sample.addEventListener('click', () => {
    try {
      getStore().createSong(SAMPLE_SONG);
    } catch (error) {
      console.error(error);
      showToast(SAVE_FAILED_MESSAGE, 'warning');
      return;
    }
    onChange();
  });
  return h('div', { class: 'message' }, [
    h('p', { text: 'Belum ada lagu. Tempel lirik + chord dari situs chord favoritmu.' }),
    h('div', { class: 'message-actions' }, [add, sample]),
  ]);
}

export function renderLibrary(): Screen {
  const store = getStore();

  const search = h('input', {
    class: 'input search-input',
    attrs: {
      type: 'search',
      placeholder: 'Cari judul/artis…',
      'aria-label': 'Cari judul atau artis',
      autocomplete: 'off',
      enterkeyhint: 'search',
    },
  });
  const list = h('main', { class: 'screen-body library-body' });

  const render = (): void => {
    const query = search.value;
    const songs = store.listSongs(query);
    if (songs.length > 0) {
      list.replaceChildren(h('ul', { class: 'song-list' }, songs.map((song) => songRow(song, render))));
    } else if (query.trim()) {
      list.replaceChildren(
        h('div', { class: 'message' }, [h('p', { text: `Tidak ada lagu yang cocok dengan “${query.trim()}”.` })]),
      );
    } else {
      list.replaceChildren(emptyLibrary(render));
    }
  };

  search.addEventListener('input', render);

  const addButton = h('button', {
    class: 'btn btn-primary fab',
    attrs: { type: 'button', 'aria-label': 'Tambah lagu' },
  }, [icon('plus')]);
  addButton.addEventListener('click', () => navigate('/song/new'));

  const settingsButton = h('button', {
    class: 'btn btn-ghost',
    attrs: { type: 'button', 'aria-label': 'Pengaturan' },
  }, [icon('settings')]);
  settingsButton.addEventListener('click', () => navigate('/settings'));
  const setlistButton = h('button', {
    class: 'btn btn-ghost',
    attrs: { type: 'button', 'aria-label': 'Setlist' },
  }, [icon('setlist')]);
  setlistButton.addEventListener('click', () => navigate('/setlists'));

  render();

  return {
    element: h('div', { class: 'screen' }, [
      h('header', { class: 'topbar topbar-stack' }, [
        h('div', { class: 'topbar-row' }, [
          h('h1', { class: 'topbar-title', text: 'Lagu-laguku' }),
          settingsButton,
          setlistButton,
        ]),
        search,
      ]),
      list,
      addButton,
    ]),
  };
}
