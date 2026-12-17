// Render lagu (hasil parser/transposer/Mode Mudah) ke DOM. Chord tebal & berwarna, baris tidak pernah
// di-wrap. Kolom dihitung dari panjang chord yang dimainkan saja; chord asli kecil (superscript)
// diposisikan absolut sehingga tidak memakan kolom (docs/05-UI-UX.md §3).
import type { ChordToken, ParsedLine } from '../../core/parser';
import { splitTokenParens } from '../../core/parser';
import { alignChordTokens } from '../../core/transposer';
import { h } from './dom';

export interface SongViewOptions {
  /** Chord bisa diketuk (`<button data-chord>`); kalau tidak, `<span>` biasa (mis. pratinjau editor). */
  interactive?: boolean;
  /** Tampilkan chord hasil transpose kecil di samping chord pengganti. */
  showOriginal?: boolean;
}

/** Kunci chord untuk peta `played` dari `simplifySong`: chord hasil transpose tanpa kurung. */
export function chordKey(token: ChordToken): string {
  return token.original ?? splitTokenParens(token.text).core;
}

function renderChord(token: ChordToken, options: SongViewOptions): HTMLElement {
  const original =
    options.showOriginal && token.original
      ? [h('span', { class: 'song-chord-original', text: token.original, attrs: { 'aria-hidden': 'true' } })]
      : [];
  if (!options.interactive) return h('span', { class: 'song-chord' }, [token.text, ...original]);

  const label = token.original ? `${token.text}, pengganti ${token.original}` : token.text;
  const button = h('button', { class: 'song-chord', attrs: { type: 'button', 'aria-label': `Chord ${label}` } }, [
    token.text,
    ...original,
  ]);
  button.dataset.chord = chordKey(token);
  return button;
}

function renderChordLine(tokens: readonly ChordToken[], options: SongViewOptions): HTMLElement {
  const line = h('div', { class: 'song-line is-chords' });
  let length = 0;
  for (const token of alignChordTokens(tokens)) {
    if (token.col > length) line.append(' '.repeat(token.col - length));
    // Label & simbol (chord null) memakai warna baris; chord diberi warna sendiri.
    line.append(token.chord ? renderChord(token, options) : token.text);
    length = token.col + token.text.length;
  }
  return line;
}

function renderLine(line: ParsedLine, options: SongViewOptions): HTMLElement {
  if (line.kind === 'chords') return renderChordLine(line.tokens, options);
  if (line.kind === 'lyric') return h('div', { class: 'song-line is-lyric', text: line.text });
  return h('div', { class: 'song-line is-blank' });
}

export function renderSong(lines: readonly ParsedLine[], options: SongViewOptions = {}): HTMLElement {
  return h('div', { class: 'song' }, lines.map((line) => renderLine(line, options)));
}
