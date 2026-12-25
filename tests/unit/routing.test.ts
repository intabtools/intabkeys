import { describe, expect, it } from 'vitest';
import { resolveViewFromPath } from '../../src/app/routing.ts';

describe('resolveViewFromPath', () => {
  it('resolves known info routes with or without trailing slashes', () => {
    expect(resolveViewFromPath('/about')).toBe('about');
    expect(resolveViewFromPath('/about/')).toBe('about');
    expect(resolveViewFromPath('/privacy')).toBe('privacy');
    expect(resolveViewFromPath('/privacy/')).toBe('privacy');
    expect(resolveViewFromPath('/help')).toBe('help');
    expect(resolveViewFromPath('/help/')).toBe('help');
  });

  it('defaults root and unknown paths to the workspace', () => {
    expect(resolveViewFromPath('/')).toBe('workspace');
    expect(resolveViewFromPath('')).toBe('workspace');
    expect(resolveViewFromPath('/unknown')).toBe('workspace');
  });
});
