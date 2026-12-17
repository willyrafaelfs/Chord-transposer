import { describe, expect, it } from 'vitest';
import { parseSong } from '../src/core/parser';
import { fitFontSize, longestLineLength } from '../src/ui/fit-font';

describe('fitFontSize (Pas layar, 05-UI-UX §3)', () => {
  it('font = min(ukuran pengguna, lebar / (panjang × rasio))', () => {
    // 336 / (40 × 0.6) = 14
    expect(fitFontSize({ userSize: 18, availableWidth: 336, longestLine: 40 })).toBe(14);
    // baris pendek → ukuran pengguna
    expect(fitFontSize({ userSize: 18, availableWidth: 336, longestLine: 20 })).toBe(18);
  });

  it('rasio lebar karakter hasil ukur bisa dioper', () => {
    expect(fitFontSize({ userSize: 30, availableWidth: 300, longestLine: 25, charWidthRatio: 0.5 })).toBe(24);
  });

  it('dibulatkan ke bawah (0,1px) supaya pasti muat', () => {
    // 340 / (33 × 0.6) = 17.17…
    expect(fitFontSize({ userSize: 18, availableWidth: 340, longestLine: 33 })).toBe(17.1);
  });

  it('tidak lebih kecil dari 12px; sisanya digeser horizontal', () => {
    expect(fitFontSize({ userSize: 18, availableWidth: 336, longestLine: 120 })).toBe(12);
  });

  it('lagu kosong / lebar belum diketahui → ukuran pengguna', () => {
    expect(fitFontSize({ userSize: 20, availableWidth: 336, longestLine: 0 })).toBe(20);
    expect(fitFontSize({ userSize: 20, availableWidth: 0, longestLine: 30 })).toBe(20);
  });
});

describe('longestLineLength', () => {
  it('panjang baris chord (setelah dirapikan) dan lirik terpanjang', () => {
    const lines = parseSong('C        G/B   Am\nKasih setia\n\nLirik yang jauh lebih panjang').lines;
    expect(longestLineLength(lines)).toBe('Lirik yang jauh lebih panjang'.length);
    expect(longestLineLength(parseSong('Intro: C  G/B  Am  F   x2\nAku').lines)).toBe('Intro: C  G/B  Am  F   x2'.length);
  });

  it('tanpa baris → 0', () => {
    expect(longestLineLength([])).toBe(0);
  });
});
