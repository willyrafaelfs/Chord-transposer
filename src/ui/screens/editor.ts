// Layar editor: tambah/edit lagu. Lihat docs/05-UI-UX.md §2.
// Fase 3: isi disimpan di memori (draft); tombol "Tampilkan" membuka tampilan lagu.
import { MAJOR_KEY_NAMES, MINOR_KEY_NAMES } from '../../core/keys';
import { collectChords, parseSong } from '../../core/parser';
import type { SongFormat } from '../../core/parser';
import { h, option } from '../components/dom';
import { renderSong } from '../components/song-view';
import { DRAFT_ID, getDraft, updateDraft } from '../draft';
import { navigate } from '../router';
import type { Screen } from '../router';

const STATUS_DEBOUNCE_MS = 300;

const FORMAT_LABEL: Record<SongFormat, string> = {
  above: 'chord di atas lirik',
  inline: 'chord di dalam lirik [C]',
};

function field(label: string, control: HTMLElement): HTMLElement {
  return h('label', { class: 'field' }, [h('span', { class: 'field-label', text: label }), control]);
}

function keySelect(selected: string): HTMLSelectElement {
  const group = (label: string, names: readonly string[]): HTMLOptGroupElement => {
    const element = h('optgroup');
    element.label = label;
    element.append(...names.map((name) => option(name, name, name === selected)));
    return element;
  };
  return h('select', { class: 'select', attrs: { name: 'originalKey' } }, [
    group('Mayor', MAJOR_KEY_NAMES),
    group('Minor', MINOR_KEY_NAMES),
  ]);
}

export function renderEditor(): Screen {
  const draft = getDraft();

  const titleInput = h('input', {
    class: 'input',
    attrs: { type: 'text', name: 'title', autocomplete: 'off', placeholder: 'Judul lagu' },
  });
  titleInput.value = draft.title;

  const artistInput = h('input', {
    class: 'input',
    attrs: { type: 'text', name: 'artist', autocomplete: 'off', placeholder: 'Opsional' },
  });
  artistInput.value = draft.artist;

  const keyInput = keySelect(draft.originalKey);

  const contentInput = h('textarea', {
    class: 'textarea',
    attrs: {
      name: 'content',
      wrap: 'off',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocomplete: 'off',
      autocorrect: 'off',
      placeholder: 'Tempel lirik + chord di sini…',
    },
  });
  contentInput.value = draft.content;

  const status = h('p', { class: 'editor-status', attrs: { 'aria-live': 'polite' } });
  const previewButton = h('button', {
    class: 'btn',
    text: 'Pratinjau',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'editor-preview' },
  });
  const preview = h('div', { class: 'preview', attrs: { id: 'editor-preview' } });
  preview.hidden = true;

  const showButton = h('button', { class: 'btn btn-primary', text: 'Tampilkan', attrs: { type: 'button' } });

  const saveDraft = (): void => {
    updateDraft({
      title: titleInput.value,
      artist: artistInput.value,
      originalKey: keyInput.value,
      content: contentInput.value,
    });
  };

  const refresh = (): void => {
    const text = contentInput.value;
    const isEmpty = text.trim() === '';
    showButton.disabled = isEmpty;

    if (isEmpty) {
      status.textContent = 'Tempel lirik + chord untuk mulai.';
      status.classList.remove('is-warning');
      preview.replaceChildren();
      return;
    }

    const song = parseSong(text);
    const count = collectChords(song.lines).length;
    status.textContent =
      count === 0
        ? `Format: ${FORMAT_LABEL[song.format]} · belum ada chord terdeteksi`
        : `Format: ${FORMAT_LABEL[song.format]} · ${count} chord terdeteksi`;
    status.classList.toggle('is-warning', count === 0);
    if (!preview.hidden) preview.replaceChildren(renderSong(song.lines));
  };

  let timer: number | undefined;
  const scheduleRefresh = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(refresh, STATUS_DEBOUNCE_MS);
  };

  for (const input of [titleInput, artistInput, contentInput]) {
    input.addEventListener('input', saveDraft);
  }
  keyInput.addEventListener('change', saveDraft);
  contentInput.addEventListener('input', scheduleRefresh);

  previewButton.addEventListener('click', () => {
    preview.hidden = !preview.hidden;
    previewButton.setAttribute('aria-expanded', String(!preview.hidden));
    previewButton.textContent = preview.hidden ? 'Pratinjau' : 'Tutup pratinjau';
    refresh();
  });

  showButton.addEventListener('click', () => {
    saveDraft();
    navigate(`/song/${DRAFT_ID}`);
  });

  refresh();

  const element = h('div', { class: 'screen' }, [
    h('header', { class: 'topbar' }, [h('h1', { class: 'topbar-title', text: 'Lagu baru' }), showButton]),
    h('main', { class: 'screen-body' }, [
      h('form', { class: 'editor-form', attrs: { novalidate: '' } }, [
        field('Judul', titleInput),
        field('Artis', artistInput),
        field('Kunci asli', keyInput),
        field('Lirik + chord', contentInput),
        status,
        h('div', {}, [previewButton]),
        preview,
      ]),
    ]),
  ]);

  // Enter di input teks tidak boleh mengirim form (memuat ulang halaman).
  element.addEventListener('submit', (event) => event.preventDefault());

  return { element, destroy: () => window.clearTimeout(timer) };
}
