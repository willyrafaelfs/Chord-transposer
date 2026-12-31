// Apa yang diisi otomatis di editor setelah teks dibersihkan (docs/09-TEMPEL-PINTAR.md §6).
// Fungsi murni: tidak menyentuh DOM.
import { detectKey } from '../core/key-detect';
import type { KeyName } from '../core/keys';
import type { CleanResult } from '../core/paste-cleaner';
import { parseSong } from '../core/parser';
import { extractCapo, extractKeyHint, extractTitleArtist } from '../core/song-meta';

export interface FillState {
  title: string;
  artist: string;
  /** Kunci asli hanya diisi otomatis untuk lagu baru… */
  isNew: boolean;
  /** …dan selama pengguna belum memilih sendiri. */
  keyTouched: boolean;
  /** Kunci sekarang berasal dari teks: tebakan tidak boleh menimpanya. */
  keyFromText: boolean;
}

export interface FillPlan {
  /** `null` = biarkan isian apa adanya. */
  title: string | null;
  artist: string | null;
  key: { name: KeyName; label: string; fromText: boolean } | null;
  /** Tebakan yakin yang berbeda dari kunci tertulis. */
  suggestion: KeyName | null;
  capo: number | null;
}

function planKey(result: CleanResult, state: FillState): Pick<FillPlan, 'key' | 'suggestion'> {
  if (!state.isNew || state.keyTouched) return { key: null, suggestion: null };

  const hint = extractKeyHint(result.header);
  const guess = detectKey(parseSong(result.content).lines);
  if (hint) {
    const label = hint.endsWith('m') ? `dari teks (${hint})` : `dari teks (Do = ${hint})`;
    const suggestion = guess && guess.confidence === 'high' && guess.key !== hint ? guess.key : null;
    return { key: { name: hint, label, fromText: true }, suggestion };
  }
  if (!guess || state.keyFromText) return { key: null, suggestion: null };

  const label = `ditebak dari chord · ${guess.confidence === 'high' ? 'yakin' : 'kurang yakin'}`;
  return { key: { name: guess.key, label, fromText: false }, suggestion: null };
}

export function planAutofill(result: CleanResult, state: FillState): FillPlan {
  const found = extractTitleArtist(result.header);
  return {
    title: found && state.title.trim() === '' ? found.title : null,
    artist: found && state.artist.trim() === '' ? found.artist : null,
    ...planKey(result, state),
    capo: extractCapo(result.header),
  };
}

export function describeCleaning(result: CleanResult): string {
  const parts = [
    [result.removedBefore, 'di awal'],
    [result.removedAfter, 'di akhir'],
    [result.removedInside, 'di tengah'],
  ]
    .filter(([count]) => Number(count) > 0)
    .map(([count, where], index) => `${count}${index === 0 ? ' baris' : ''} ${where}`);
  return parts.length === 0 ? 'Teks dibersihkan.' : `Teks dibersihkan: ${parts.join(', ')} dibuang.`;
}
