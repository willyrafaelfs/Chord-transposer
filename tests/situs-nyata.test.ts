// Bagian atas halaman dari situs yang benar-benar dipakai (lirik dipotong).
import { describe, expect, it } from 'vitest';
import { cleanPastedSong } from '../src/core/paste-cleaner';
import { extractCapo, extractKeyHint, extractTitleArtist } from '../src/core/song-meta';

const pages = {
  jrChord: `S’perti Bapa Sayang AnakNya
Jeffry S Tjandra

Chord S’perti Bapa Sayang AnakNya (Jeffry S Tjandra)

Bait :
  E             A/E             E
Bapa, Besar Sungguh Kasih Setia-Mu`,
  psalmnote: `Seperti Bapa Sayang Anak 

Vetri Kumaseh, Best of the Best Vetri Kumaseh

Key: C
[Verse]
  C            F/C        G   C   Am
Bapa besar sungguh kasih setiaMu`,
  suaraNafiri: `SPERTI BAPA SAYANG ANAKNYA
Julita Manik
Key: D

  D             G            A  D
BAPA, BESAR SUNGGUH KASIH SETIA-MU`,
  ultimateGuitar: `Kunci Gitar Jeffry S. Tjandra Seperti Bapa Sayang Anaknya chord

Transpose
Tuning: E A D G B EKey: ECapo: No capo
[Verse I]
 
  E             A/E             E
Bapa, Besar Sungguh Kasih Setia-Mu`,
};

describe('judul & artis dari situs nyata', () => {
  it.each([
    ['jrChord', 'S’perti Bapa Sayang AnakNya', 'Jeffry S Tjandra'],
    ['psalmnote', 'Seperti Bapa Sayang Anak', 'Vetri Kumaseh'],
    ['suaraNafiri', 'SPERTI BAPA SAYANG ANAKNYA', 'Julita Manik'],
    // Judul dan artis tidak dipisah oleh apa pun: semuanya jadi judul.
    ['ultimateGuitar', 'Jeffry S. Tjandra Seperti Bapa Sayang Anaknya', ''],
  ] as const)('%s', (site, title, artist) => {
    expect(extractTitleArtist(cleanPastedSong(pages[site]).header)).toEqual({ title, artist });
  });
});

describe('label bagian pertama tidak ikut terbuang', () => {
  it.each([
    ['jrChord', 'Bait :'],
    ['psalmnote', '[Verse]'],
    ['ultimateGuitar', '[Verse I]'],
  ] as const)('%s mulai dari %s', (site, label) => {
    expect(cleanPastedSong(pages[site]).content.split('\n')[0]).toBe(label);
  });
});

describe('Ultimate Guitar: kunci dan capo yang menempel', () => {
  it('terbaca', () => {
    expect(extractKeyHint(['Tuning: E A D G B EKey: ECapo: No capo'])).toBe('E');
    expect(extractCapo(['Tuning: E A D G B EKey: ECapo: 2nd fret'])).toBeNull();
    expect(extractCapo(['Tuning: E A D G B EKey: ECapo: 2'])).toBe(2);
  });
});

describe('baris kunci bukan bagian lagu', () => {
  it.each([
    ['psalmnote', 'C'],
    ['suaraNafiri', 'D'],
  ] as const)('%s: kunci tertulis %s', (site, key) => {
    expect(extractKeyHint(cleanPastedSong(pages[site]).header)).toBe(key);
  });
});
