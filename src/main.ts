// Bootstrap aplikasi + router hash (lihat docs/02-ARSITEKTUR.md).
import './styles/main.css';
import { h } from './ui/components/dom';
import { navigate, startRouter } from './ui/router';
import type { Route, Screen } from './ui/router';
import { renderEditor } from './ui/screens/editor';
import { renderLibrary } from './ui/screens/library';
import { renderSettings } from './ui/screens/settings';
import { renderSetlistPlay } from './ui/screens/setlist-play';
import { renderSetlistEditor, renderSetlists } from './ui/screens/setlists';
import { renderViewer } from './ui/screens/viewer';
import { registerServiceWorker } from './ui/platform/service-worker';
import { consumeShare } from './ui/platform/share-target';
import { warnIfStorageProblem } from './ui/storage-warning';
import { applyTheme } from './ui/theme';
import { getStore } from './store/store';

const routes: Route[] = [
  { pattern: '/', render: renderLibrary },
  { pattern: '/song/new', render: renderEditor },
  { pattern: '/song/:id/edit', render: renderEditor },
  { pattern: '/song/:id', render: renderViewer },
  { pattern: '/settings', render: renderSettings },
  { pattern: '/setlists', render: renderSetlists },
  { pattern: '/setlist/:id', render: renderSetlistEditor },
  { pattern: '/setlist/:id/play/:index', render: renderSetlistPlay },
];

function notFound(): Screen {
  const home = h('button', { class: 'btn btn-primary', text: 'Ke halaman awal', attrs: { type: 'button' } });
  home.addEventListener('click', () => navigate('/'));
  return {
    element: h('div', { class: 'screen' }, [
      h('main', { class: 'screen-body' }, [
        h('div', { class: 'message' }, [h('p', { text: 'Halaman tidak ditemukan.' }), home]),
      ]),
    ]),
  };
}

const app = document.querySelector<HTMLDivElement>('#app');
if (app) {
  applyTheme(getStore().getSettings().theme);
  consumeShare();
  startRouter(app, routes, notFound);
  warnIfStorageProblem();
  registerServiceWorker();
}
