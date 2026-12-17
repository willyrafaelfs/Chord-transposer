// Lagu yang sedang dikerjakan, disimpan di memori saja (Fase 3: belum ada penyimpanan).
// TODO (Fase 4): ganti dengan store (localStorage) dan id lagu sungguhan.
import sampleSong from '../../docs/contoh-lagu.txt?raw';
import type { KeyName } from '../core/keys';

export interface DraftSong {
  title: string;
  artist: string;
  originalKey: KeyName;
  /** Teks asli; tidak pernah diubah oleh transpose. */
  content: string;
  offset: number;
}

/** Id rute sementara untuk tampilan lagu: `#/song/draft`. */
export const DRAFT_ID = 'draft';

// Untuk sementara editor diisi lagu contoh supaya mudah dicoba.
let draft: DraftSong = {
  title: 'Lagu Contoh',
  artist: 'Penulis Contoh',
  originalKey: 'C',
  content: sampleSong,
  offset: 0,
};

export function getDraft(): Readonly<DraftSong> {
  return draft;
}

export function updateDraft(patch: Partial<DraftSong>): void {
  draft = { ...draft, ...patch };
}
