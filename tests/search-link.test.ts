import { describe, expect, it } from 'vitest';
import { chordSearchUrl } from '../src/ui/search-link';

describe('chordSearchUrl', () => {
  it.each([
    ['Lagu Pagi', '', 'https://www.google.com/search?q=Lagu%20Pagi%20chord'],
    ['Lagu Pagi', 'Band Contoh', 'https://www.google.com/search?q=Lagu%20Pagi%20Band%20Contoh%20chord'],
    ['Rock & Roll', '', 'https://www.google.com/search?q=Rock%20%26%20Roll%20chord'],
    ['  ', '', null],
  ])('%j + %j', (title, artist, url) => {
    expect(chordSearchUrl(title, artist)).toBe(url);
  });
});
