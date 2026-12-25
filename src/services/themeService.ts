import type { ThemeMode } from '../types/domain';
import { uiPrefsRepo } from './storage/repositories';

const THEME_FAST_KEY = 'edai_theme';

export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(mode);
  root.style.colorScheme = mode;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', mode === 'dark' ? '#09090b' : '#f4f4f5');
  }

  try {
    localStorage.setItem(THEME_FAST_KEY, mode);
  } catch {
    // ignore
  }
  uiPrefsRepo.save({ theme: mode });
}

export function getInitialTheme(): ThemeMode {
  const saved = uiPrefsRepo.get().theme;
  if (saved === 'light' || saved === 'dark') return saved;
  try {
    const fast = localStorage.getItem(THEME_FAST_KEY);
    if (fast === 'light' || fast === 'dark') return fast;
  } catch {
    // ignore
  }
  return 'dark';
}
