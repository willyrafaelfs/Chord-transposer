// Layar editor: tambah/edit lagu. Lihat docs/05-UI-UX.md §2.
// Isian disimpan otomatis sebagai draft supaya tidak hilang kalau halaman tertutup tidak sengaja.
import { icon } from '../components/icons';
import { MAJOR_KEY_NAMES, MINOR_KEY_NAMES } from '../../core/keys';
import { cleanPastedSong } from '../../core/paste-cleaner';
import { extractTitleArtist } from '../../core/song-meta';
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
import { describeCleaning, planAutofill } from '../paste-fill';
import { planShare, takePendingShare } from '../platform/share-target';
import type { SharedContent } from '../platform/share-target';
import { chordSearchUrl } from '../search-link';
import { warnIfStorageProblem } from '../storage-warning';
import { SAVE_FAILED_MESSAGE } from '../text';

const DEBOUNCE_MS = 300;
const LIBRARY_PATH = '/';
const LINK_ONLY_MESSAGE =
  'Yang terkirim hanya link. Buka halamannya, pilih semua teks lagu, lalu Bagikan lagi ke Chord Transposer.';
const NO_SHARE_MESSAGE = 'Tidak ada teks yang bisa dipakai.';
const NO_CHORD_MESSAGE = 'Tidak ada chord yang terdeteksi.';
const CLIPBOARD_FAILED_MESSAGE = 'Tidak bisa membaca clipboard. Tahan lama di kotak lagu lalu pilih Tempel.';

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
  return (
    a.title === b.title &&
    a.artist === b.artist &&
    a.originalKey === b.originalKey &&
    a.content === b.content &&
    a.sourceUrl === b.sourceUrl &&
    a.lastOffset === b.lastOffset
  );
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
    ? {
        title: existing.title,
        artist: existing.artist ?? '',
        originalKey: existing.originalKey,
        content: existing.content,
        sourceUrl: existing.sourceUrl,
      }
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

  // Nilai yang tidak punya kolom isian sendiri.
  let sourceUrl: string | undefined;
  let lastOffset: number | undefined;
  let capo: number | null = null;

  const fill = (values: SongInput): void => {
    titleInput.value = values.title;
    artistInput.value = values.artist;
    keyInput.value = values.originalKey;
    contentInput.value = values.content;
    sourceUrl = values.sourceUrl;
    lastOffset = values.lastOffset;
  };
  fill(initial);
  capo = restored?.capo ?? null;

  // Draft yang sudah punya kunci selain bawaan dianggap pilihan pengguna.
  let keyTouched = restored !== null && restored.originalKey !== EMPTY_SONG.originalKey;
  let keyFromText = false;

  const values = (): SongInput => ({
    title: titleInput.value,
    artist: artistInput.value,
    originalKey: keyInput.value,
    content: contentInput.value,
    sourceUrl,
    lastOffset,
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

  const cancelButton = h('button', { class: 'btn btn-ghost', attrs: { type: 'button' } }, [icon('back'), 'Batal']);
  const saveButton = h('button', { class: 'btn btn-primary', text: 'Simpan', attrs: { type: 'button' } });

  const draftNotice = h('div', { class: 'notice', attrs: { role: 'status' } });
  if (restored) {
    const discard = h('button', { class: 'btn', text: 'Buang draft', attrs: { type: 'button' } });
    discard.addEventListener('click', () => {
      fill(baseline);
      capo = null;
      keyTouched = false;
      resetHints();
      clearOwnDraft();
      draftNotice.remove();
      renderExtras();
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
    if (isDirty()) store.saveDraft({ songId, ...values(), ...(capo === null ? {} : { capo }) });
    else clearOwnDraft();
  };

  // ---------- tempel pintar ----------

  const button = (text: string, extraClass = ''): HTMLButtonElement =>
    h('button', { class: `btn ${extraClass}`.trim(), text, attrs: { type: 'button' } });

  const swapButton = button('');
  swapButton.append(icon('swap'));
  swapButton.setAttribute('aria-label', 'Tukar judul dan artis');
  const pasteButton = button('Tempel');
  pasteButton.prepend(icon('paste'));
  const searchLink = h('a', { class: 'btn', attrs: { target: '_blank', rel: 'noopener' } }, [icon('search'), 'Cari chord']);
  const cleanButton = button('Bersihkan');
  cleanButton.prepend(icon('clean'));
  const keyNote = h('div', { class: 'key-note', attrs: { 'aria-live': 'polite' } });
  const cleanNotice = h('div', { class: 'notice', attrs: { role: 'status' } });
  const capoNotice = h('div', { class: 'notice is-stacked' });
  const sourceRow = h('p', { class: 'source-row' });
  const linkNotice = h('div', { class: 'notice is-stacked', attrs: { role: 'status' } });
  linkNotice.hidden = true;
  cleanNotice.hidden = true;

  /** Label kunci dan baris "Teks dibersihkan" hanya berlaku sampai isinya diubah. */
  function resetHints(): void {
    keyFromText = false;
    keyNote.replaceChildren();
    cleanNotice.hidden = true;
  }

  function renderSearchLink(): void {
    const url = chordSearchUrl(titleInput.value, artistInput.value);
    if (url) searchLink.setAttribute('href', url);
    else searchLink.removeAttribute('href');
    searchLink.setAttribute('aria-disabled', String(url === null));
  }

  function renderCapo(): void {
    capoNotice.hidden = capo === null;
    if (capo === null) return;
    const applied = lastOffset === capo;
    const toggle = button(applied ? `Nada disamakan (+${capo})` : `Samakan nadanya (+${capo})`);
    if (applied) toggle.prepend(icon('check'));
    toggle.setAttribute('aria-pressed', String(applied));
    toggle.addEventListener('click', () => {
      lastOffset = applied ? undefined : (capo ?? undefined);
      renderCapo();
      flushDraft();
    });
    capoNotice.replaceChildren(
      h('p', {
        text: `Sumber ini ditulis untuk capo ${capo}. Tanpa capo, bunyinya ${capo} semitone lebih rendah dari aslinya.`,
      }),
      toggle,
    );
  }

  function renderSource(): void {
    sourceRow.hidden = sourceUrl === undefined;
    if (sourceUrl === undefined) return;
    let domain = sourceUrl;
    try {
      domain = new URL(sourceUrl).hostname;
    } catch {
      // URL tidak bisa diurai: tampilkan apa adanya.
    }
    const remove = button('×', 'btn-ghost');
    remove.setAttribute('aria-label', 'Hapus link sumber');
    remove.addEventListener('click', () => {
      sourceUrl = undefined;
      renderSource();
      flushDraft();
    });
    sourceRow.replaceChildren(
      'Sumber: ',
      h('a', { text: domain, attrs: { href: sourceUrl, target: '_blank', rel: 'noopener' } }),
      remove,
    );
  }

  function renderExtras(): void {
    renderSearchLink();
    renderCapo();
    renderSource();
    cleanButton.disabled = contentInput.value.trim() === '';
  }

  /** Setelah isi diubah oleh kode (event `input` tidak terpicu). */
  function commit(): void {
    window.clearTimeout(timer);
    renderExtras();
    refresh();
    flushDraft();
  }

  function setKey(name: string, label: string): void {
    keyInput.value = name;
    keyNote.replaceChildren(h('span', { text: label }));
  }

  /** Bersihkan `raw`, taruh di kotak lagu, lalu isi field yang masih kosong. */
  function applyCleaned(raw: string): void {
    const result = cleanPastedSong(raw);
    if (!result.ok) {
      contentInput.value = raw;
      resetHints();
      showToast(NO_CHORD_MESSAGE, 'warning');
      commit();
      return;
    }

    const plan = planAutofill(result, {
      title: titleInput.value,
      artist: artistInput.value,
      isNew: songId === null,
      keyTouched,
      keyFromText,
    });
    contentInput.value = result.content;
    if (plan.title !== null) titleInput.value = plan.title;
    if (plan.artist !== null) artistInput.value = plan.artist;
    if (plan.key) {
      setKey(plan.key.name, plan.key.label);
      keyFromText = plan.key.fromText;
    }
    const suggestion = plan.suggestion;
    if (suggestion) {
      const use = button(`Pakai ${suggestion}`);
      use.addEventListener('click', () => {
        keyTouched = true;
        setKey(suggestion, 'dipilih sendiri');
        commit();
      });
      keyNote.append(h('span', { text: `Chord-nya lebih mirip ${suggestion}` }), use);
    }
    if (plan.capo !== null) capo = plan.capo;

    cleanNotice.hidden = result.content === raw;
    if (!cleanNotice.hidden) {
      const undo = button('Batalkan');
      undo.addEventListener('click', () => {
        contentInput.value = raw;
        cleanNotice.hidden = true;
        commit();
      });
      cleanNotice.replaceChildren(h('p', { text: describeCleaning(result) }), undo);
    }
    commit();
  }

  contentInput.addEventListener('paste', (event) => {
    if (contentInput.value.trim() !== '') return; // kotak sudah berisi: tempel biasa
    const text = event.clipboardData?.getData('text/plain');
    if (!text) return;
    event.preventDefault();
    applyCleaned(text);
  });

  pasteButton.addEventListener('click', () => {
    void (async () => {
      let text: string;
      try {
        text = await navigator.clipboard.readText();
      } catch {
        showToast(CLIPBOARD_FAILED_MESSAGE, 'warning'); // ditolak atau tidak didukung
        return;
      }
      if (!text) return;
      if (contentInput.value.trim() === '') {
        applyCleaned(text);
      } else {
        contentInput.setRangeText(text, contentInput.selectionStart, contentInput.selectionEnd, 'end');
        cleanNotice.hidden = true;
        commit();
      }
    })();
  });

  cleanButton.addEventListener('click', () => applyCleaned(contentInput.value));

  swapButton.addEventListener('click', () => {
    [titleInput.value, artistInput.value] = [artistInput.value, titleInput.value];
    commit();
  });

  // ---------- kiriman dari menu Bagikan ----------

  /** Kosongkan isian (draft lama dibuang atas persetujuan pengguna). */
  function resetForm(): void {
    fill(baseline);
    capo = null;
    keyTouched = false;
    resetHints();
    draftNotice.remove();
  }

  /** Judul & artis dari judul halaman, hanya untuk field yang masih kosong. */
  function fillFromPageTitle(title: string): void {
    const found = extractTitleArtist([title]);
    if (!found) return;
    if (titleInput.value.trim() === '') titleInput.value = found.title;
    if (artistInput.value.trim() === '') artistInput.value = found.artist;
  }

  function applyShare(shared: SharedContent, kind: 'song' | 'link' | 'empty'): void {
    if (shared.url) sourceUrl = shared.url;
    if (kind === 'song') applyCleaned(shared.text);
    if (kind === 'link' && shared.url) {
      linkNotice.hidden = false;
      linkNotice.replaceChildren(
        h('p', { text: LINK_ONLY_MESSAGE }),
        h('a', { class: 'btn', text: 'Buka halaman', attrs: { href: shared.url, target: '_blank', rel: 'noopener' } }),
      );
    }
    if (kind === 'empty') showToast(NO_SHARE_MESSAGE, 'warning');
    else fillFromPageTitle(shared.title);
    commit();
  }

  function receiveShare(): void {
    const shared = songId === null ? takePendingShare() : null;
    if (!shared) return;
    const plan = planShare(shared, restored?.content ?? '');
    if (plan.draft === 'apply') {
      applyShare(shared, plan.kind);
    } else if (plan.draft === 'keep') {
      if (plan.kind === 'empty') showToast(NO_SHARE_MESSAGE, 'warning');
    } else {
      void confirmDialog({
        title: 'Ganti draft?',
        message: 'Ada lagu baru yang belum disimpan. Ganti dengan yang dibagikan?',
        confirmText: 'Ganti',
        cancelText: 'Batal',
      }).then((ok) => {
        if (!ok) return;
        resetForm();
        applyShare(shared, plan.kind);
      });
    }
  }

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
    renderExtras();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      refresh();
      flushDraft();
    }, DEBOUNCE_MS);
  };

  for (const input of [titleInput, artistInput, contentInput]) input.addEventListener('input', onEdit);
  // Batalkan sesudah diketik ulang akan membuang ketikan: sembunyikan.
  contentInput.addEventListener('input', () => {
    cleanNotice.hidden = true;
  });
  keyInput.addEventListener('change', () => {
    keyTouched = true;
    keyFromText = false;
    keyNote.replaceChildren();
    onEdit();
  });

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

  renderExtras();
  refresh();
  receiveShare();

  const element = h('div', { class: 'screen' }, [
    h('header', { class: 'topbar' }, [
      cancelButton,
      h('h1', { class: 'topbar-title', text: existing ? 'Edit lagu' : 'Lagu baru' }),
      saveButton,
    ]),
    h('main', { class: 'screen-body' }, [
      h('form', { class: 'editor-form', attrs: { novalidate: '' } }, [
        ...(restored ? [draftNotice] : []),
        linkNotice,
        h('div', { class: 'title-row' }, [field('Judul', titleInput), swapButton]),
        field('Artis', artistInput),
        field('Kunci asli', keyInput),
        keyNote,
        capoNotice,
        h('div', { class: 'paste-actions' }, [pasteButton, searchLink, cleanButton]),
        field('Lirik + chord', contentInput),
        cleanNotice,
        status,
        sourceRow,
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
