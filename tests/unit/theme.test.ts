import { describe, expect, it } from 'vitest';
import {
  getToggledTheme,
  isResolvedTheme,
  readSessionThemeOverride,
  resolveActiveTheme,
  writeSessionThemeOverride,
} from '../../src/platform/theme.ts';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('theme helpers', () => {
  it('validates supported resolved themes', () => {
    expect(isResolvedTheme('light')).toBe(true);
    expect(isResolvedTheme('dark')).toBe(true);
    expect(isResolvedTheme('system')).toBe(false);
    expect(isResolvedTheme('sepia')).toBe(false);
    expect(isResolvedTheme(null)).toBe(false);
  });

  it('resolves active theme from session override or device scheme', () => {
    expect(resolveActiveTheme(null, 'dark')).toBe('dark');
    expect(resolveActiveTheme(null, 'light')).toBe('light');
    expect(resolveActiveTheme('light', 'dark')).toBe('light');
    expect(resolveActiveTheme('dark', 'light')).toBe('dark');
  });

  it('toggles directly between light and dark', () => {
    expect(getToggledTheme('light')).toBe('dark');
    expect(getToggledTheme('dark')).toBe('light');
  });

  it('stores and reads manual override in session storage', () => {
    const storage = createMemoryStorage();
    expect(readSessionThemeOverride(storage)).toBeNull();
    expect(writeSessionThemeOverride('dark', storage)).toBe(true);
    expect(readSessionThemeOverride(storage)).toBe('dark');
    expect(writeSessionThemeOverride('light', storage)).toBe(true);
    expect(readSessionThemeOverride(storage)).toBe('light');
  });

  it('handles unavailable or throwing storage gracefully', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readSessionThemeOverride(null)).toBeNull();
    expect(writeSessionThemeOverride('dark', null)).toBe(false);
    expect(readSessionThemeOverride(throwingStorage)).toBeNull();
    expect(writeSessionThemeOverride('dark', throwingStorage)).toBe(false);
  });
});
