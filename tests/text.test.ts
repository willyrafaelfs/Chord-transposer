import { describe, expect, it } from 'vitest';
import { formatSetlistDate, localDateString, setlistName, songCountText, songTitle } from '../src/ui/text';

describe('teks tampilan', () => {
  it('songTitle & setlistName: kosong → pengganti', () => {
    expect(songTitle({ title: '  ' })).toBe('Tanpa judul');
    expect(setlistName({ name: '' })).toBe('Setlist tanpa nama');
    expect(setlistName({ name: ' Ibadah ' })).toBe('Ibadah');
  });

  it('songCountText', () => {
    expect(songCountText(0)).toBe('Belum ada lagu');
    expect(songCountText(1)).toBe('1 lagu');
    expect(songCountText(12)).toBe('12 lagu');
  });

  it('localDateString memakai tanggal lokal (bukan UTC)', () => {
    expect(localDateString(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(localDateString(new Date(2026, 11, 31, 0, 5))).toBe('2026-12-31');
  });

  it('formatSetlistDate: tanggal Indonesia singkat', () => {
    expect(formatSetlistDate('2026-12-20')).toBe('20 Des 2026');
    expect(formatSetlistDate('2026-08-03')).toBe('3 Agu 2026');
  });
});
