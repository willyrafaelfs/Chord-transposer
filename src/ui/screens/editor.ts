// Layar editor: tambah/edit lagu. Lihat docs/05-UI-UX.md §2.
// Isian disimpan otomatis sebagai draft supaya tidak hilang kalau halaman tertutup tidak sengaja.
import { MAJOR_KEY_NAMES, MINOR_KEY_NAMES } from '../../core/keys';
import { collectChords, parseSong } from '../../core/parser';
import type { SongFormat } from '../../core/parser';
import { getStore } from '../../store/store';
import type { Song } from '../../store/schema';
import type { SongInput } from '../../store/store';
import { confirmDialog } from '../components/dialog';
import { h, option } from '../components/dom';
import { renderSong } from '../components/song-view';
import { showToast } from '../components/toast';
import { navigate, replacePath } from '../router';
import type { RouteParams, Screen } from '../router';
import { warnIfStorageProblem } from '../storage-warning';
import { SAVE_FAILED_MESSAGE } from '../text';

const DEBOUNCE_MS = 300;
const LIBRARY_PATH = '/';

const FORMAT_LABEL: Record<SongFormat, string> = {
  above: 'chord di atas lirik',
  inline: 'chord di dalam lirik [C]',
};

const EMPTY_SONG: SongInput = { title: '', artist: '', originalKey: 'C', content: '' };

function field(label: string, control: HTMLElement): HTMLElement {
  return h('label', { class: 'field' }, [h('span', { class: 'field-label', text: label }), control]);
}

function keySelect(): HTMLSelectElement {
  const group = (label: string, names: readonly string[]): HTMLOptGroupElement => {
    const element = h('optgroup');
    element.label = label;
    element.append(...names.map((name) => option(name, name)));
    return element;
  };
  return h('select', { class: 'select', attrs: { name: 'originalKey' } }, [
    group('Mayor', MAJOR_KEY_NAMES),
    group('Minor', MINOR_KEY_NAMES),
  ]);
}

function sameInput(a: SongInput, b: SongInput): boolean {
  return a.title === b.title && a.artist === b.artist && a.originalKey === b.originalKey && a.content === b.content;
}

function notFound(): Screen {
  const back = h('button', { class: 'btn btn-primary', text: 'Ke perpustakaan', attrs: { type: 'button' } });
  back.addEventListener('click', () => navigate(LIBRARY_PATH));
  return {
    element: h('div', { class: 'screen' }, [
      h('main', { class: 'screen-body' }, [h('div', { class: 'message' }, [h('p', { text: 'Lagu tidak ditemukan.' }), back])]),
    ]),
  };
}

export function renderEditor(params: RouteParams): Screen {
  const store = getStore();
  const songId = params.id ?? null;
  const existing = songId === null ? null : store.getSong(songId);
  if (songId !== null && !existing) return notFound();

  const baseline: SongInput = existing
    ? { title: existing.title, artist: existing.artist ?? '', originalKey: existing.originalKey, content: existing.content }
    : EMPTY_SONG;

  const draft = store.getDraft();
  const restored = draft && draft.songId === songId && !sameInput(draft, baseline) ? draft : null;
  const initial = restored ?? baseline;

  // ---------- elemen ----------

  const titleInput = h('input', {
    class: 'input',
    attrs: { type: 'text', name: 'title', autocomplete: 'off', placeholder: 'Judul lagu' },
  });
  const artistInput = h('input', {
    class: 'input',
    attrs: { type: 'text', name: 'artist', autocomplete: 'off', placeholder: 'Opsional' },
  });
  const keyInput = keySelect();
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

  const fill = (values: SongInput): void => {
    titleInput.value = values.title;
    artistInput.value = values.artist;
    keyInput.value = values.originalKey;
    contentInput.value = values.content;
  };
  fill(initial);

  const values = (): SongInput => ({
    title: titleInput.value,
    artist: artistInput.value,
    originalKey: keyInput.value,
    content: contentInput.value,
  });
  const isDirty = (): boolean => !sameInput(values(), baseline);

  const status = h('p', { class: 'editor-status', attrs: { 'aria-live': 'polite' } });
  const previewButton = h('button', {
    class: 'btn',
    text: 'Pratinjau',
    attrs: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'editor-preview' },
  });
  const preview = h('div', { class: 'preview', attrs: { id: 'editor-preview' } });
  preview.hidden = true;

  const cancelButton = h('button', { class: 'btn btn-ghost', text: '← Batal', attrs: { type: 'button' } });
  const saveButton = h('button', { class: 'btn btn-primary', text: 'Simpan', attrs: { type: 'button' } });

  const draftNotice = h('div', { class: 'notice', attrs: { role: 'status' } });
  if (restored) {
    const discard = h('button', { class: 'btn', text: 'Buang draft', attrs: { type: 'button' } });
    discard.addEventListener('click', () => {
      fill(baseline);
      clearOwnDraft();
      draftNotice.remove();
      refresh();
    });
    draftNotice.append(h('p', { text: 'Isian yang belum disimpan dipulihkan.' }), discard);
  }

  // ---------- draft otomatis ----------

  let finished = false; // sudah disimpan atau dibuang: jangan tulis draft lagi

  /** Hanya draft milik lagu ini yang boleh dibuang (draft lagu lain tetap aman). */
  const clearOwnDraft = (): void => {
    if (store.getDraft()?.songId === songId) store.clearDraft();
  };

  const flushDraft = (): void => {
    if (finished) return;
    if (isDirty()) store.saveDraft({ songId, ...values() });
    else clearOwnDraft();
  };

  // ---------- info format & pratinjau ----------

  /** Status tombol Simpan diperbarui langsung (tanpa debounce) supaya bisa langsung diketuk. */
  function updateSaveButton(): void {
    saveButton.disabled = contentInput.value.trim() === '';
  }

  function refresh(): void {
    const text = contentInput.value;
    const isEmpty = text.trim() === '';
    updateSaveButton();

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
  }

  let timer: number | undefined;
  const onEdit = (): void => {
    updateSaveButton();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      refresh();
      flushDraft();
    }, DEBOUNCE_MS);
  };

  for (const input of [titleInput, artistInput, contentInput]) input.addEventListener('input', onEdit);
  keyInput.addEventListener('change', onEdit);

  // Simpan draft segera kalau halaman ditutup/disembunyikan (pindah aplikasi, layar mati).
  const onHide = (): void => {
    if (document.visibilityState === 'hidden') flushDraft();
  };
  window.addEventListener('pagehide', flushDraft);
  document.addEventListener('visibilitychange', onHide);

  // ---------- aksi ----------

  previewButton.addEventListener('click', () => {
    preview.hidden = !preview.hidden;
    previewButton.setAttribute('aria-expanded', String(!preview.hidden));
    previewButton.textContent = preview.hidden ? 'Pratinjau' : 'Tutup pratinjau';
    refresh();
  });

  saveButton.addEventListener('click', () => {
    const input = values();
    if (input.content.trim() === '') return;
    let saved: Song | null;
    try {
      saved = songId === null ? store.createSong(input) : store.updateSong(songId, input);
    } catch (error) {
      console.error(error);
      showToast(SAVE_FAILED_MESSAGE, 'warning'); // jangan gagal diam-diam; draft tetap tersimpan
      return;
    }
    if (!saved) return;
    finished = true;
    clearOwnDraft();
    warnIfStorageProblem();
    // Ganti rute editor dengan tampilan lagu: tombol kembali mengarah ke perpustakaan.
    replacePath(`/song/${encodeURIComponent(saved.id)}`);
  });

  cancelButton.addEventListener('click', () => {
    if (!isDirty()) {
      finished = true;
      clearOwnDraft();
      navigate(LIBRARY_PATH);
      return;
    }
    void confirmDialog({
      title: 'Buang perubahan?',
      message: 'Isian yang belum disimpan akan hilang.',
      confirmText: 'Buang',
      cancelText: 'Lanjut edit',
      danger: true,
    }).then((ok) => {
      if (!ok) return;
      finished = true;
      clearOwnDraft();
      navigate(LIBRARY_PATH);
    });
  });

  refresh();

  const element = h('div', { class: 'screen' }, [
    h('header', { class: 'topbar' }, [
      cancelButton,
      h('h1', { class: 'topbar-title', text: existing ? 'Edit lagu' : 'Lagu baru' }),
      saveButton,
    ]),
    h('main', { class: 'screen-body' }, [
      h('form', { class: 'editor-form', attrs: { novalidate: '' } }, [
        ...(restored ? [draftNotice] : []),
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

  return {
    element,
    destroy: () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', flushDraft);
      document.removeEventListener('visibilitychange', onHide);
      flushDraft(); // pindah layar tanpa simpan/batal (mis. tombol kembali browser): isian tetap aman
    },
  };
}
