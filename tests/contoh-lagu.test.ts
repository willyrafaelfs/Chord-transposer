import { describe, expect, it } from 'vitest';
import song from '../docs/contoh-lagu.txt?raw';
import { parseKey } from '../src/core/keys';
import { parseSong } from '../src/core/parser';
import type { ParsedLine } from '../src/core/parser';
import { chordLineToString, transposeSong } from '../src/core/transposer';

// Snapshot untuk cek manual: setiap baris diberi penanda jenisnya.
// C = baris chord, L = lirik, kosong = blank.
function render(lines: readonly ParsedLine[]): string {
  return lines
    .map((line) => {
      if (line.kind === 'chords') return `C | ${chordLineToString(line.tokens)}`;
      if (line.kind === 'lyric') return `L | ${line.text}`;
      return '  |';
    })
    .join('\n');
}

function transposed(offset: number, target: string): string {
  const key = parseKey(target);
  if (!key) throw new Error(`Kunci tidak valid di test: ${target}`);
  return render(transposeSong(parseSong(song).lines, offset, key));
}

describe('docs/contoh-lagu.txt', () => {
  it('terbaca sebagai format above', () => {
    expect(parseSong(song).format).toBe('above');
  });

  it('kunci asli C (offset 0)', () => {
    expect(transposed(0, 'C')).toMatchSnapshot();
  });

  it('naik ke D (+2, kres)', () => {
    expect(transposed(2, 'D')).toMatchSnapshot();
  });

  it('naik ke Eb (+3, mol)', () => {
    expect(transposed(3, 'Eb')).toMatchSnapshot();
  });
});
