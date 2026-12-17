// Lagu contoh untuk dicoba dari perpustakaan yang masih kosong.
import content from '../../docs/contoh-lagu.txt?raw';
import type { SongInput } from '../store/store';

export const SAMPLE_SONG: SongInput = {
  title: 'Lagu Contoh',
  artist: 'Penulis Contoh',
  originalKey: 'C',
  content,
};
