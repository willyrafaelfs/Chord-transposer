import { describe, expect, it } from 'vitest';
import { exportFileName, formatSetlistDate, importSummaryText, localDateString, setlistName, songCountText, songTitle } from '../src/ui/text';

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

describe('teks export/import', () => {
  const counts = (added: number, updated: number, kept: number) => ({ added, updated, kept });

  it('exportFileName memakai tanggal lokal', () => {
    expect(exportFileName(new Date(2026, 11, 20, 23, 59))).toBe('chord-transposer-2026-12-20.json');
  });

  it('importSummaryText: isi file + apa yang akan terjadi', () => {
    const text = importSummaryText({
      totals: { songs: 12, setlists: 2 },
      summary: { songs: counts(5, 3, 4), setlists: counts(1, 0, 1), droppedItems: 0 },
      dropped: 0,
    });
    expect(text).toBe(
      [
        'File berisi 12 lagu dan 2 setlist.',
        '• Ditambahkan: 5 lagu, 1 setlist',
        '• Diperbarui (versi file lebih baru): 3 lagu',
        '• Dilewati (versi di perangkat ini sama/lebih baru): 4 lagu, 1 setlist',
        'Tidak ada data yang dihapus.',
      ].join('\n'),
    );
  });

  it('importSummaryText: baris kosong dihilangkan, data rusak disebut', () => {
    const text = importSummaryText({
      totals: { songs: 1, setlists: 0 },
      summary: { songs: counts(1, 0, 0), setlists: counts(0, 0, 0), droppedItems: 2 },
      dropped: 3,
    });
    expect(text).toBe(
      [
        'File berisi 1 lagu dan 0 setlist.',
        '• Ditambahkan: 1 lagu',
        '• 3 data rusak di file dilewati',
        '• 2 lagu di setlist dilewati karena lagunya tidak ada',
        'Tidak ada data yang dihapus.',
      ].join('\n'),
    );
  });
});
