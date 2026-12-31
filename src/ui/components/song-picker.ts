// Dialog pilih lagu dari perpustakaan (dengan pencarian), untuk menambah lagu ke setlist.
// Ketuk lagu = langsung ditambahkan; dialog tetap terbuka supaya bisa menambah beberapa lagu.
import { icon } from './icons';
import type { Song } from '../../store/schema';
import { songTitle } from '../text';
import { openDialog } from './dialog';
import { h } from './dom';

export interface SongPickerOptions {
  listSongs: (query: string) => Song[];
  /** `true` kalau lagu berhasil ditambahkan. */
  onPick: (song: Song) => boolean;
  onClose: () => void;
}

export function openSongPicker(options: SongPickerOptions): void {
  const added = new Map<string, number>(); // songId → berapa kali ditambahkan di dialog ini
  const search = h('input', {
    class: 'input',
    attrs: { type: 'search', placeholder: 'Cari judul/artis…', 'aria-label': 'Cari lagu', autocomplete: 'off' },
  });
  const list = h('ul', { class: 'picker-list' });
  const status = h('p', { class: 'picker-status', attrs: { role: 'status' } });

  const render = (): void => {
    const songs = options.listSongs(search.value);
    list.replaceChildren(
      ...songs.map((song) => {
        const count = added.get(song.id) ?? 0;
        const row = h('button', { class: 'picker-row', attrs: { type: 'button' } }, [
          h('span', { class: 'song-row-text' }, [
            h('span', { class: 'song-row-title', text: songTitle(song) }),
            ...(song.artist ? [h('span', { class: 'song-row-artist', text: song.artist })] : []),
          ]),
          h('span', { class: 'picker-added' }, count > 0 ? [icon('check'), `${count}×`] : [icon('plus')]),
        ]);
        row.setAttribute('aria-label', `Tambah ${songTitle(song)}${count > 0 ? `, sudah ditambahkan ${count} kali` : ''}`);
        row.addEventListener('click', () => {
          if (!options.onPick(song)) return;
          added.set(song.id, count + 1);
          status.textContent = `${songTitle(song)} ditambahkan.`;
          render();
          list.querySelectorAll<HTMLButtonElement>('.picker-row')[songs.indexOf(song)]?.focus();
        });
        return h('li', {}, [row]);
      }),
    );
    if (songs.length === 0) {
      list.append(h('li', { class: 'picker-empty', text: search.value.trim() ? 'Tidak ada lagu yang cocok.' : 'Perpustakaan masih kosong.' }));
    }
  };
  search.addEventListener('input', render);
  render();

  const done = h('button', { class: 'btn btn-primary', text: 'Selesai', attrs: { value: '' } });
  const dialog = h('dialog', { class: 'dialog picker', attrs: { 'aria-label': 'Tambah lagu ke setlist' } }, [
    h('form', { class: 'dialog-box picker-box', attrs: { method: 'dialog' } }, [
      h('div', { class: 'picker-head' }, [h('h2', { class: 'dialog-title', text: 'Tambah lagu' }), done]),
      search,
      status,
      list,
    ]),
  ]);
  // Enter di kolom cari jangan menutup dialog.
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });
  openDialog(dialog, options.onClose);
  search.focus();
}
