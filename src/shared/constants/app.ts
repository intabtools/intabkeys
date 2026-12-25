import type { AppView } from '../types/app.ts';

export const APP_NAME = 'InTab Keys';
export const APP_ORG = 'InTab Tools';
export const APP_DOMAIN = 'https://keys.intabtools.in';
export const APP_REPO_URL = 'https://github.com/intabtools/intabkeys';

export const THEME_STORAGE_KEY = 'intabkeys.theme';

export const VIEW_PATHS: Record<AppView, string> = {
  workspace: '/',
  about: '/about',
  privacy: '/privacy',
  help: '/help',
};

export const VIEW_TITLES: Record<AppView, string> = {
  workspace: 'InTab Keys — Privacy-First Typing and Coding Practice',
  about: 'About — InTab Keys',
  privacy: 'Privacy — InTab Keys',
  help: 'Help — InTab Keys',
};
