// Dialog buatan sendiri (bukan alert/confirm/prompt). Memakai <dialog> bawaan supaya Esc & fokus
// ditangani browser. Dialog otomatis tertutup kalau rute berganti.
import { h } from './dom';

/** Pasang function openDialog(dialog: HTMLDialogElement, onClose: () => void): void { tampilkan `<dialog>` modal; dilepas dari DOM saat tertutup (termasuk saat rute berganti). */
export function openDialog(dialog: HTMLDialogElement, onClose: () => void = () => {}): void {
  const closeOnRoute = (): void => dialog.close();
  dialog.addEventListener('close', () => {
    window.removeEventListener('hashchange', closeOnRoute);
    dialog.remove();
    onClose();
  });
  // Ketuk area gelap di luar kotak dialog = batal.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close('');
  });
  window.addEventListener('hashchange', closeOnRoute);
  document.body.append(dialog);
  dialog.showModal();
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  danger?: boolean;
}

/** Dialog konfirmasi. Hasil `true` hanya kalau tombol konfirmasi diketuk. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const cancel = h('button', {
      class: 'btn',
      text: options.cancelText ?? 'Batal',
      attrs: { value: 'cancel', autofocus: '' },
    });
    const confirm = h('button', {
      class: options.danger ? 'btn btn-danger' : 'btn btn-primary',
      text: options.confirmText,
      attrs: { value: 'confirm' },
    });
    const titleId = `dialog-title-${Date.now()}`;
    const dialog = h('dialog', { class: 'dialog', attrs: { 'aria-labelledby': titleId } }, [
      h('form', { class: 'dialog-box', attrs: { method: 'dialog' } }, [
        h('h2', { class: 'dialog-title', text: options.title, attrs: { id: titleId } }),
        h('p', { class: 'dialog-message', text: options.message }),
        h('div', { class: 'dialog-actions' }, [cancel, confirm]),
      ]),
    ]);
    openDialog(dialog, () => resolve(dialog.returnValue === 'confirm'));
  });
}

export interface SheetAction {
  label: string;
  danger?: boolean;
  onSelect: () => void;
}

/** Menu aksi dari bawah layar (zona jempol). */
export function actionSheet(title: string, actions: readonly SheetAction[]): void {
  const buttons = actions.map((action, index) =>
    h('button', {
      class: action.danger ? 'btn sheet-action is-danger' : 'btn sheet-action',
      text: action.label,
      attrs: { value: String(index) },
    }),
  );
  const cancel = h('button', { class: 'btn sheet-action', text: 'Batal', attrs: { value: '', autofocus: '' } });
  const dialog = h('dialog', { class: 'dialog sheet', attrs: { 'aria-label': title } }, [
    h('form', { class: 'dialog-box sheet-box', attrs: { method: 'dialog' } }, [
      h('p', { class: 'sheet-title', text: title }),
      ...buttons,
      cancel,
    ]),
  ]);
  openDialog(dialog, () => {
    const action = dialog.returnValue === '' ? undefined : actions[Number(dialog.returnValue)];
    action?.onSelect();
  });
}
