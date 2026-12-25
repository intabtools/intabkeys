<script lang="ts">
  import { Code2, Monitor, Moon, ShieldCheck, Sun, Type } from '@lucide/svelte';
  import BrandMark from '../shared/components/BrandMark.svelte';
  import SegmentedControl from '../shared/components/SegmentedControl.svelte';
  import type { AppView, PracticeMode, ThemePreference } from '../shared/types/app.ts';

  interface Props {
    mode: PracticeMode;
    view: AppView;
    themePreference: ThemePreference;
    onModeChange: (mode: PracticeMode) => void;
    onNavigate: (view: AppView) => void;
    onCycleTheme: () => void;
  }

  let { mode, view, themePreference, onModeChange, onNavigate, onCycleTheme }: Props = $props();

  const themeLabels: Record<ThemePreference, string> = {
    system: 'Theme: System (click to switch to Light)',
    light: 'Theme: Light (click to switch to Dark)',
    dark: 'Theme: Dark (click to switch to System)',
  };

  function handleLinkClick(event: MouseEvent, target: AppView): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onNavigate(target);
  }
</script>

<header class="app-header">
  <div class="header-inner">
    <a
      href="/"
      class="brand-link"
      aria-label="InTab Keys home"
      onclick={(event) => handleLinkClick(event, 'workspace')}
    >
      <BrandMark size={26} />
      <span class="wordmark"><strong>InTab</strong> <span>Keys</span></span>
    </a>

    <div class="mode-slot">
      <SegmentedControl
        ariaLabel="Practice mode"
        value={mode}
        compact
        options={[
          { value: 'text', label: 'Text', icon: textIcon },
          { value: 'code', label: 'Code', icon: codeIcon },
        ]}
        onChange={onModeChange}
      />
    </div>

    <div class="header-actions">
      <a
        href="/privacy"
        class={['privacy-indicator', view === 'privacy' && 'active']}
        aria-label="Privacy: Runs on your device"
        title="All practice runs locally on your device"
        onclick={(event) => handleLinkClick(event, 'privacy')}
      >
        <ShieldCheck size={15} aria-hidden="true" />
        <span class="privacy-label">Runs on your device</span>
      </a>

      <button
        type="button"
        class="icon-btn"
        aria-label={themeLabels[themePreference]}
        title={themeLabels[themePreference]}
        onclick={onCycleTheme}
      >
        {#if themePreference === 'system'}
          <Monitor size={18} aria-hidden="true" />
        {:else if themePreference === 'light'}
          <Sun size={18} aria-hidden="true" />
        {:else}
          <Moon size={18} aria-hidden="true" />
        {/if}
      </button>
    </div>
  </div>
</header>

{#snippet textIcon()}
  <Type size={15} />
{/snippet}

{#snippet codeIcon()}
  <Code2 size={15} />
{/snippet}

<style>
  .app-header {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background-color: var(--background);
    border-bottom: 1px solid var(--border);
  }

  .header-inner {
    max-width: var(--container-max);
    margin: 0 auto;
    min-height: var(--header-height);
    padding: var(--space-2) var(--space-4);
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--space-3);
  }

  .brand-link {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    padding: var(--space-1);
    margin-left: calc(var(--space-1) * -1);
    border-radius: var(--radius-sm);
    color: var(--text);
    text-decoration: none;
  }

  .brand-link:hover {
    text-decoration: none;
  }

  .wordmark {
    font-size: 1.125rem;
    letter-spacing: -0.02em;
    line-height: 1;
    white-space: nowrap;
  }

  .wordmark strong {
    font-weight: 700;
    color: var(--text);
  }

  .wordmark span {
    font-weight: 400;
    color: var(--text-muted);
  }

  .mode-slot {
    justify-self: center;
  }

  .header-actions {
    justify-self: end;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .privacy-indicator {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.3125rem 0.625rem;
    border-radius: var(--radius-pill);
    font-size: var(--text-xs);
    font-weight: 500;
    color: var(--text-muted);
    background-color: var(--surface-2);
    border: 1px solid var(--border);
    white-space: nowrap;
    transition:
      color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard);
  }

  .privacy-indicator:hover {
    color: var(--text);
    border-color: var(--border-strong);
    text-decoration: none;
  }

  .privacy-indicator.active {
    color: var(--accent);
    background-color: var(--accent-soft);
    border-color: var(--accent);
  }

  @media (max-width: 719.98px) {
    .header-inner {
      grid-template-columns: 1fr auto;
      grid-template-areas:
        'brand actions'
        'mode mode';
      gap: var(--space-2);
      padding: var(--space-2) var(--space-3);
    }

    .brand-link {
      grid-area: brand;
    }

    .header-actions {
      grid-area: actions;
    }

    .mode-slot {
      grid-area: mode;
      justify-self: stretch;
      display: grid;
    }

    .privacy-label {
      display: none;
    }

    .privacy-indicator {
      width: var(--touch-target);
      height: var(--touch-target);
      justify-content: center;
      padding: 0;
      border-radius: var(--radius-sm);
      background-color: transparent;
      border-color: transparent;
    }
  }
</style>
