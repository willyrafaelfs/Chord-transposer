// Tema gelap/terang: atribut data-theme di <html> + warna bar browser (meta theme-color).
import type { Settings } from '../store/schema';

const THEME_COLOR: Readonly<Record<Settings['theme'], string>> = { dark: '#0f1115', light: '#ffffff' };

export function applyTheme(theme: Settings['theme']): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}
