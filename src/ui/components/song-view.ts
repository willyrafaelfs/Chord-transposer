// Render lagu (hasil parser/transposer) ke DOM. Chord tebal & berwarna, baris tidak pernah di-wrap.
import type { ChordToken, ParsedLine } from '../../core/parser';
import { alignChordTokens } from '../../core/transposer';
import { h } from './dom';

function renderChordLine(tokens: readonly ChordToken[]): HTMLElement {
  const line = h('div', { class: 'song-line is-chords' });
  let length = 0;
  for (const token of alignChordTokens(tokens)) {
    if (token.col > length) line.append(' '.repeat(token.col - length));
    // Label & simbol (chord null) memakai warna baris; chord diberi warna sendiri.
    line.append(token.chord ? h('span', { class: 'song-chord', text: token.text }) : token.text);
    length = token.col + token.text.length;
  }
  return line;
}

function renderLine(line: ParsedLine): HTMLElement {
  if (line.kind === 'chords') return renderChordLine(line.tokens);
  if (line.kind === 'lyric') return h('div', { class: 'song-line is-lyric', text: line.text });
  return h('div', { class: 'song-line is-blank' });
}

export function renderSong(lines: readonly ParsedLine[]): HTMLElement {
  return h('div', { class: 'song' }, lines.map(renderLine));
}
