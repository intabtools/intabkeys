// Applies the session theme override or device color scheme before first paint.
(() => {
  let saved = null;
  try {
    saved = sessionStorage.getItem('intabkeys.theme');
  } catch {
    // Storage may be unavailable in restricted contexts; fall back to device preference.
  }

  const prefersDark = Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const hasOverride = saved === 'light' || saved === 'dark';
  const resolved = hasOverride ? saved : prefersDark ? 'dark' : 'light';

  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeSource = hasOverride ? 'session' : 'system';
})();
