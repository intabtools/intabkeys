<script lang="ts">
  import { onMount } from 'svelte';
  import InfoPage from '../features/pages/InfoPage.svelte';
  import {
    applyTheme,
    getNextThemePreference,
    getSystemTheme,
    readStoredThemePreference,
    watchSystemTheme,
    writeStoredThemePreference,
  } from '../platform/theme.ts';
  import type {
    AppView,
    PracticeMode,
    ResolvedTheme,
    ThemePreference,
  } from '../shared/types/app.ts';
  import AppFooter from './AppFooter.svelte';
  import AppHeader from './AppHeader.svelte';
  import WorkspacePlaceholder from './WorkspacePlaceholder.svelte';
  import { navigateToView, resolveViewFromPath, syncDocumentTitle } from './routing.ts';

  let mode = $state<PracticeMode>('text');
  let view = $state<AppView>(
    typeof window !== 'undefined' ? resolveViewFromPath(window.location.pathname) : 'workspace'
  );
  let themePreference = $state<ThemePreference>(readStoredThemePreference());
  let systemTheme = $state<ResolvedTheme>(getSystemTheme());

  $effect(() => {
    applyTheme(themePreference, systemTheme);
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

    window.addEventListener('popstate', handlePopState);
    return () => {
      stopWatchingTheme();
      window.removeEventListener('popstate', handlePopState);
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

  function handleCycleTheme(): void {
    const next = getNextThemePreference(themePreference);
    themePreference = next;
    writeStoredThemePreference(next);
  }
</script>

<a class="skip-link" href="#main-content">Skip to main content</a>

<AppHeader
  {mode}
  {view}
  {themePreference}
  onModeChange={handleModeChange}
  onNavigate={handleNavigate}
  onCycleTheme={handleCycleTheme}
/>

<main id="main-content" class="app-main" tabindex="-1">
  {#if view === 'workspace'}
    <WorkspacePlaceholder {mode} />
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
