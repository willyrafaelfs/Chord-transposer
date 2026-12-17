import { describe, expect, it } from 'vitest';
import { parseFrets } from '../src/core/fretboard';
import { describeFrets, diagramLayout } from '../src/ui/components/chord-diagram';

describe('diagramLayout', () => {
  it('open chord: jendela mulai fret 1 (nut tampil), tanda x/○ di atas', () => {
    expect(diagramLayout(parseFrets('x32010'))).toEqual({
      startFret: 1,
      showNut: true,
      positionLabel: null,
      rows: 5,
      markers: ['x', null, null, 'o', null, 'o'],
      dots: [
        { string: 1, row: 2 },
        { string: 2, row: 1 },
        { string: 4, row: 0 },
      ],
    });
  });

  it('fret terendah ≤ 3: tidak digeser walau fret tertinggi 5', () => {
    const layout = diagramLayout(parseFrets('x35543'));
    expect(layout).toMatchObject({ startFret: 1, showNut: true, positionLabel: null, rows: 5 });
  });

  it('fret terendah > 3: jendela digeser + label posisi', () => {
    const layout = diagramLayout(parseFrets('466544'));
    expect(layout).toMatchObject({ startFret: 4, showNut: false, positionLabel: '4fr', rows: 5 });
    expect(layout.dots).toContainEqual({ string: 0, row: 0 });
    expect(layout.dots).toContainEqual({ string: 1, row: 2 });
  });

  it('fret ≥ 10 dari generator', () => {
    const layout = diagramLayout([null, 10, 12, 12, 12, 10]);
    expect(layout).toMatchObject({ startFret: 10, positionLabel: '10fr', rows: 5 });
    expect(layout.markers).toEqual(['x', null, null, null, null, null]);
  });

  it('semua senar lepas/x', () => {
    expect(diagramLayout([0, 0, 0, null, null, null])).toMatchObject({ startFret: 1, rows: 5, dots: [] });
  });

  it('rentang fret lebih dari 5 → baris ditambah supaya semua titik muat', () => {
    expect(diagramLayout([1, null, null, null, null, 7]).rows).toBe(7);
  });
});

describe('describeFrets (untuk pembaca layar)', () => {
  it('senar 6 sampai 1', () => {
    expect(describeFrets(parseFrets('x20202'))).toBe('senar 6 sampai 1: x 2 0 2 0 2');
  });
});
