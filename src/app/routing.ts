import { VIEW_PATHS, VIEW_TITLES } from '../shared/constants/app.ts';
import type { AppView } from '../shared/types/app.ts';

export function resolveViewFromPath(pathname: string): AppView {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/about':
      return 'about';
    case '/privacy':
      return 'privacy';
    case '/help':
      return 'help';
    default:
      return 'workspace';
  }
}

export function navigateToView(view: AppView, replace = false): void {
  if (typeof window === 'undefined') return;
  const targetPath = VIEW_PATHS[view];
  if (window.location.pathname !== targetPath) {
    if (replace) {
      window.history.replaceState({}, '', targetPath);
    } else {
      window.history.pushState({}, '', targetPath);
    }
  }
  document.title = VIEW_TITLES[view];
}

export function syncDocumentTitle(view: AppView): void {
  if (typeof document !== 'undefined') {
    document.title = VIEW_TITLES[view];
  }
}
