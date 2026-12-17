// Mode panggung di dalam setlist (#/setlist/:id/play/:index). Lihat docs/05-UI-UX.md §4.
// Kunci & level disimpan ke item setlist, bukan ke lagu. Pindah lagu dengan ◀ ▶ atau swipe.
import { getStore } from '../../store/store';
import { replacePath } from '../router';
import type { RouteParams, Screen } from '../router';
import { setlistPath, setlistPlayPath } from './setlists';
import { messageScreen, renderSongScreen } from './song-screen';

export function renderSetlistPlay(params: RouteParams): Screen {
  const store = getStore();
  const setlist = store.getSetlist(params.id);
  if (!setlist) return messageScreen('Setlist tidak ditemukan.', { label: 'Ke daftar setlist', path: '/setlists' });

  const index = Number(params.index);
  const item = Number.isInteger(index) ? setlist.items[index] : undefined;
  const song = item ? store.getSong(item.songId) : null;
  if (!item || !song) {
    return messageScreen('Lagu ini tidak ada di setlist.', { label: 'Ke setlist', path: setlistPath(setlist.id) });
  }

  const total = setlist.items.length;
  // replacePath: pindah lagu tidak menumpuk riwayat; tombol ← selalu kembali ke edit setlist.
  const goTo = (next: number): (() => void) | null =>
    next >= 0 && next < total ? () => replacePath(setlistPlayPath(setlist.id, next)) : null;

  return renderSongScreen(song, {
    offset: item.offset,
    level: item.easyLevel,
    onOffsetChange: (offset) => store.setSetlistItemOffset(setlist.id, index, offset),
    onLevelChange: (level) => store.setSetlistItemEasyLevel(setlist.id, index, level),
    back: { path: setlistPath(setlist.id), label: 'Kembali ke setlist' },
    setlist: { position: index + 1, total, onPrev: goTo(index - 1), onNext: goTo(index + 1) },
  });
}
