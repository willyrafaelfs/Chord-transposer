// Bootstrap aplikasi + router hash (lihat docs/02-ARSITEKTUR.md).
// TODO (Fase 3): pasang router hash dan render layar sesuai rute.
import './styles/main.css';

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  const heading = document.createElement('h1');
  heading.textContent = 'Chord Transposer';
  app.replaceChildren(heading);
}
