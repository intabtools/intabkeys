import { THEME_STORAGE_KEY } from '../shared/constants/app.ts';
import type { ResolvedTheme } from '../shared/types/app.ts';

export function isResolvedTheme(value: string | null | undefined): value is ResolvedTheme {
  return value === 'light' || value === 'dark';
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function readSessionThemeOverride(
  storage: Pick<Storage, 'getItem'> | null = typeof sessionStorage !== 'undefined'
    ? sessionStorage
    : null
): ResolvedTheme | null {
  if (!storage) return null;
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY);
    return isResolvedTheme(saved) ? saved : null;
  } catch {
    // Storage may be blocked in private or restricted browser contexts.
    return null;
  }
}

export function writeSessionThemeOverride(
  theme: ResolvedTheme,
  storage: Pick<Storage, 'setItem'> | null = typeof sessionStorage !== 'undefined'
    ? sessionStorage
    : null
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function resolveActiveTheme(
  override: ResolvedTheme | null,
  systemTheme: ResolvedTheme
): ResolvedTheme {
  return override ?? systemTheme;
}

export function getToggledTheme(current: ResolvedTheme): ResolvedTheme {
  return current === 'dark' ? 'light' : 'dark';
}

export function applyTheme(
  override: ResolvedTheme | null,
  systemTheme: ResolvedTheme
): ResolvedTheme {
  const resolved = resolveActiveTheme(override, systemTheme);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeSource = override === null ? 'system' : 'session';
  }
  return resolved;
}

export function watchSystemTheme(onChange: (theme: ResolvedTheme) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const listener = (event: MediaQueryListEvent) => {
    onChange(event.matches ? 'dark' : 'light');
  };
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}
