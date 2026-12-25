// Applies stored theme preference before first paint to prevent a flash of the wrong theme.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem('intabkeys.theme');
  } catch {
    // Storage may be unavailable in restricted contexts; fall back to system preference.
  }

  const prefersDark = Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const resolved = saved === 'light' || saved === 'dark' ? saved : prefersDark ? 'dark' : 'light';

  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePreference =
    saved === 'light' || saved === 'dark' ? saved : 'system';
})();
