// Diagram chord (SVG). Lihat docs/05-UI-UX.md bagian "Diagram chord".
// 6 senar vertikal (kiri = E rendah), 5 fret horizontal, titik untuk jari, x/○ di atas.
// Kalau fret terendah > 3, jendela fret digeser dan diberi label posisi (mis. "4fr").
import type { Fret } from '../../core/fretboard';
import type { Voicing } from '../../core/voicings';
import { h } from './dom';

const MIN_ROWS = 5;
const SHIFT_ABOVE = 3;

export interface DiagramLayout {
  /** Fret yang ada di baris pertama jendela. */
  startFret: number;
  /** Nut (garis tebal) tampil kalau jendela mulai dari fret 1. */
  showNut: boolean;
  positionLabel: string | null;
  rows: number;
  /** Per senar: `x` tidak dibunyikan, `o` senar lepas, `null` ditekan. */
  markers: ('x' | 'o' | null)[];
  /** Titik jari; `row` 0 = baris pertama jendela. */
  dots: { string: number; row: number }[];
}

/** Hitung tata letak diagram (fungsi murni, mudah dites). */
export function diagramLayout(frets: readonly Fret[]): DiagramLayout {
  const pressed = frets.filter((f): f is number => f !== null && f > 0);
  const lowest = pressed.length > 0 ? Math.min(...pressed) : 1;
  const highest = pressed.length > 0 ? Math.max(...pressed) : 1;
  const startFret = lowest > SHIFT_ABOVE ? lowest : 1;

  return {
    startFret,
    showNut: startFret === 1,
    positionLabel: startFret === 1 ? null : `${startFret}fr`,
    rows: Math.max(MIN_ROWS, highest - startFret + 1),
    markers: frets.map((f) => (f === null ? 'x' : f === 0 ? 'o' : null)),
    dots: frets.flatMap((f, string) => (f !== null && f > 0 ? [{ string, row: f - startFret }] : [])),
  };
}

/** Teks untuk pembaca layar, mis. "senar 6 sampai 1: x 2 0 2 0 2". */
export function describeFrets(frets: readonly Fret[]): string {
  return `senar 6 sampai 1: ${frets.map((f) => (f === null ? 'x' : String(f))).join(' ')}`;
}

// ---------- Render SVG ----------

const SVG_NS = 'http://www.w3.org/2000/svg';
const WIDTH = 120;
const LEFT = 28; // ruang kiri untuk label posisi
const STRING_GAP = 16;
const TOP = 42; // nama chord + tanda x/○
const FRET_GAP = 20;

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Readonly<Record<string, string | number>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

const stringX = (string: number): number => LEFT + string * STRING_GAP;

/**
 * Diagram chord sebagai `<svg>` (±120×150px). Nama chord dirender lewat textContent.
 * Tanpa voicing → kotak teks "Bentuk belum tersedia".
 */
export function renderChordDiagram(name: string, voicing: Voicing | null): Element {
  if (!voicing) {
    return h('div', { class: 'chord-diagram is-empty' }, [
      h('div', { class: 'chord-diagram-name', text: name }),
      h('p', { text: 'Bentuk belum tersedia.' }),
    ]);
  }

  const layout = diagramLayout(voicing.frets);
  const gridBottom = TOP + layout.rows * FRET_GAP;
  const height = gridBottom + 8;
  const right = stringX(voicing.frets.length - 1);

  const root = svg('svg', {
    class: 'chord-diagram',
    viewBox: `0 0 ${WIDTH} ${height}`,
    width: WIDTH,
    height,
    role: 'img',
    'aria-label': `${name}, ${describeFrets(voicing.frets)}`,
  });
  root.append(svg('title', {}, `${name}, ${describeFrets(voicing.frets)}`));
  root.append(svg('text', { class: 'chord-diagram-name', x: (LEFT + right) / 2, y: 15, 'text-anchor': 'middle' }, name));

  // Tanda x / ○ di atas senar.
  layout.markers.forEach((marker, string) => {
    const x = stringX(string);
    const y = TOP - 10;
    if (marker === 'o') {
      root.append(svg('circle', { class: 'chord-diagram-open', cx: x, cy: y, r: 4 }));
    } else if (marker === 'x') {
      root.append(svg('path', { class: 'chord-diagram-muted', d: `M${x - 4} ${y - 4}L${x + 4} ${y + 4}M${x + 4} ${y - 4}L${x - 4} ${y + 4}` }));
    }
  });

  // Fret (horizontal) & senar (vertikal).
  for (let row = 0; row <= layout.rows; row++) {
    const y = TOP + row * FRET_GAP;
    const isNut = row === 0 && layout.showNut;
    root.append(svg('line', { class: isNut ? 'chord-diagram-nut' : 'chord-diagram-fret', x1: LEFT, y1: y, x2: right, y2: y }));
  }
  voicing.frets.forEach((_, string) => {
    const x = stringX(string);
    root.append(svg('line', { class: 'chord-diagram-string', x1: x, y1: TOP, x2: x, y2: gridBottom }));
  });

  if (layout.positionLabel) {
    root.append(
      svg('text', { class: 'chord-diagram-position', x: 2, y: TOP + FRET_GAP / 2 + 4 }, layout.positionLabel),
    );
  }

  for (const dot of layout.dots) {
    root.append(
      svg('circle', { class: 'chord-diagram-dot', cx: stringX(dot.string), cy: TOP + (dot.row + 0.5) * FRET_GAP, r: 6 }),
    );
  }

  return root;
}
