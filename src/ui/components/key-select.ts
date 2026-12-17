// Dropdown kunci: 12 kunci dengan mode yang sama dengan kunci asli, lencana ● / ●● / ●●●,
// kunci asli ditandai "(asli)". Dipakai di tampilan lagu dan item setlist.
import type { KeyDifficulty } from '../../core/key-difficulty';
import { keysOfMode, parseKey } from '../../core/keys';
import type { KeyInfo, KeyName } from '../../core/keys';
import { difficultyDots, difficultyWord } from '../text';
import { h, option } from './dom';

export function createKeySelect(original: KeyInfo, label: string): HTMLSelectElement {
  return h(
    'select',
    { class: 'select', attrs: { 'aria-label': label } },
    keysOfMode(original.minor).map((key) => option(key.name, key.name)),
  );
}

/** Tulis ulang teks opsi dengan lencana terbaru (nilai terpilih tidak berubah). */
export function updateKeyBadges(select: HTMLSelectElement, original: KeyInfo, badges: ReadonlyMap<KeyName, KeyDifficulty>): void {
  for (const opt of select.options) {
    const difficulty = badges.get(opt.value) ?? 3;
    const isOriginal = parseKey(opt.value)?.root === original.root;
    opt.textContent = `${opt.value}  ${difficultyDots(difficulty)}${isOriginal ? '  (asli)' : ''}`;
    opt.setAttribute('aria-label', `${opt.value}, ${difficultyWord(difficulty)}${isOriginal ? ', kunci asli' : ''}`);
  }
}
