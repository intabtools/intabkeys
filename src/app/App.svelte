<script lang="ts">
  import { onMount } from 'svelte';
  import CodePracticeWorkspace from '../features/code-practice/CodePracticeWorkspace.svelte';
  import InfoPage from '../features/pages/InfoPage.svelte';
  import TextPracticeWorkspace from '../features/text-practice/TextPracticeWorkspace.svelte';
  import {
    applyTheme,
    getSystemTheme,
    getToggledTheme,
    readSessionThemeOverride,
    resolveActiveTheme,
    watchSystemTheme,
    writeSessionThemeOverride,
  } from '../platform/theme.ts';
  import type { AppView, PracticeMode, ResolvedTheme } from '../shared/types/app.ts';
  import AppFooter from './AppFooter.svelte';
  import AppHeader from './AppHeader.svelte';
  import { navigateToView, resolveViewFromPath, syncDocumentTitle } from './routing.ts';

  let mode = $state<PracticeMode>('text');
  let view = $state<AppView>(
    typeof window !== 'undefined' ? resolveViewFromPath(window.location.pathname) : 'workspace'
  );
  let themeOverride = $state<ResolvedTheme | null>(readSessionThemeOverride());
  let systemTheme = $state<ResolvedTheme>(getSystemTheme());
  const activeTheme = $derived(resolveActiveTheme(themeOverride, systemTheme));

  $effect(() => {
    applyTheme(themeOverride, systemTheme);
  });

  $effect(() => {
    syncDocumentTitle(view);
  });

  onMount(() => {
    const stopWatchingTheme = watchSystemTheme((next) => {
      systemTheme = next;
    });

    const handlePopState = () => {
      view = resolveViewFromPath(window.location.pathname);
    };

    // Re-sync on bfcache / tab restoration so session overrides and OS scheme stay accurate.
    const handlePageShow = () => {
      const stored = readSessionThemeOverride();
      if (stored !== null) {
        themeOverride = stored;
      }
      systemTheme = getSystemTheme();
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      stopWatchingTheme();
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  });

  function handleModeChange(nextMode: PracticeMode): void {
    mode = nextMode;
    if (view !== 'workspace') {
      handleNavigate('workspace');
    }
  }

  function handleNavigate(nextView: AppView): void {
    view = nextView;
    navigateToView(nextView);
  }

  function handleToggleTheme(): void {
    document.documentElement.dataset.themeSwitching = '';
    const next = getToggledTheme(activeTheme);
    themeOverride = next;
    writeSessionThemeOverride(next);
    requestAnimationFrame(() => {
      delete document.documentElement.dataset.themeSwitching;
    });
  }
</script>

<a class="skip-link" href="#main-content">Skip to main content</a>

<AppHeader
  {mode}
  {view}
  theme={activeTheme}
  onModeChange={handleModeChange}
  onNavigate={handleNavigate}
  onToggleTheme={handleToggleTheme}
/>

<main id="main-content" class="app-main" tabindex="-1">
  {#if view === 'workspace'}
    {#if mode === 'text'}
      <TextPracticeWorkspace />
    {:else}
      <CodePracticeWorkspace />
    {/if}
  {:else}
    <InfoPage {view} onBack={() => handleNavigate('workspace')} />
  {/if}
</main>

<AppFooter {view} onNavigate={handleNavigate} />

<style>
  .app-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    outline: none;
  }
</style>
