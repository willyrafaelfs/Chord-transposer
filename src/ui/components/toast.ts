// Pesan singkat di atas layar yang hilang sendiri (tidak menghalangi, tidak perlu diketuk).
import { h } from './dom';

const TOAST_MS = 5000;

export function showToast(message: string, tone: 'info' | 'warning' = 'info'): void {
  const toast = h('div', {
    class: tone === 'warning' ? 'toast is-warning' : 'toast',
    text: message,
    attrs: { role: 'status' },
  });
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), TOAST_MS);
}
