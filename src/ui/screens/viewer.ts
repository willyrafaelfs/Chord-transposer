// Tampilan lagu biasa (#/song/:id): kunci & level terakhir disimpan ke lagu.
import { getStore } from '../../store/store';
import type { RouteParams, Screen } from '../router';
import { messageScreen, renderSongScreen } from './song-screen';

export function renderViewer(params: RouteParams): Screen {
  const store = getStore();
  const song = store.getSong(params.id);
  if (!song) return messageScreen('Lagu tidak ditemukan.', { label: 'Ke perpustakaan', path: '/' });
  return renderSongScreen(song, {
    offset: song.lastOffset,
    level: song.lastEasyLevel,
    onOffsetChange: (offset) => store.setLastOffset(song.id, offset),
    onLevelChange: (level) => store.setLastEasyLevel(song.id, level),
    back: { path: '/', label: 'Kembali ke perpustakaan' },
  });
}
