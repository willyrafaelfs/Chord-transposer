// Bottom sheet saat chord diketuk: diagram chord yang dimainkan, plus chord aslinya (hasil
// transpose) kalau Mode Mudah menggantinya. Lihat docs/05-UI-UX.md §3.
import type { PlayedChord } from '../../core/simplifier';
import { voicingsForChord } from '../../core/voicings';
import type { Voicing } from '../../core/voicings';
import { renderChordDiagram } from './chord-diagram';
import { openDialog } from './dialog';
import { h } from './dom';

/** Bentuk untuk chord asli: bentuk full pertama, kalau tidak ada bentuk mini pertama. */
function originalVoicing(chord: string): Voicing | null {
  const voicings = voicingsForChord(chord);
  return voicings.find((v) => v.kind === 'full') ?? voicings[0] ?? null;
}

function diagramCard(label: string, name: string, voicing: Voicing | null): HTMLElement {
  return h('figure', { class: 'chord-card' }, [
    renderChordDiagram(name, voicing),
    h('figcaption', { class: 'chord-card-label', text: label }),
  ]);
}

export function openChordSheet(played: PlayedChord): void {
  const replaced = played.played !== played.original;
  const cards = [diagramCard(replaced ? 'Dimainkan' : 'Bentuk', played.played, played.voicing)];
  if (replaced) cards.push(diagramCard(`Chord asli: ${played.original}`, played.original, originalVoicing(played.original)));

  const close = h('button', { class: 'btn sheet-action', text: 'Tutup', attrs: { value: '', autofocus: '' } });
  const dialog = h('dialog', { class: 'dialog sheet', attrs: { 'aria-label': `Chord ${played.played}` } }, [
    h('form', { class: 'dialog-box sheet-box', attrs: { method: 'dialog' } }, [
      h('p', {
        class: 'sheet-title',
        text: replaced ? `${played.played} menggantikan ${played.original}` : `Chord ${played.played}`,
      }),
      h('div', { class: 'chord-cards' }, cards),
      close,
    ]),
  ]);
  openDialog(dialog);
}
