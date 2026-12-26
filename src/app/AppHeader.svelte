<script lang="ts">
  import BrandMark from '../shared/components/BrandMark.svelte';
  import DuotoneIcon from '../shared/components/DuotoneIcon.svelte';
  import SegmentedControl from '../shared/components/SegmentedControl.svelte';
  import type { AppView, PracticeMode, ResolvedTheme } from '../shared/types/app.ts';

  interface Props {
    mode: PracticeMode;
    view: AppView;
    theme: ResolvedTheme;
    onModeChange: (mode: PracticeMode) => void;
    onNavigate: (view: AppView) => void;
    onToggleTheme: () => void;
  }

  let { mode, view, theme, onModeChange, onNavigate, onToggleTheme }: Props = $props();

  const toggleThemeLabel = $derived(
    theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  );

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
      draggable="false"
      href="/"
      class="brand-link"
      aria-label="InTab Keys home"
      onclick={(event) => handleLinkClick(event, 'workspace')}
    >
      <BrandMark size={30} />
      <span class="wordmark"><strong>InTab</strong> <span>Keys</span></span>
    </a>

    <div class="mode-slot">
      <SegmentedControl
        ariaLabel="Practice mode"
        value={mode}
        compact
        options={[
          {
            value: 'text',
            label: 'Text',
            icon: textIcon,
            accent: 'var(--accent-text)',
            accentSoft: 'var(--accent-text-soft)',
            accentEdge: 'var(--accent-text-edge)',
          },
          {
            value: 'code',
            label: 'Code',
            icon: codeIcon,
            accent: 'var(--accent-code)',
            accentSoft: 'var(--accent-code-soft)',
            accentEdge: 'var(--accent-code-edge)',
          },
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
        <span class="privacy-icon">
          <DuotoneIcon name="privacy" size={16} />
        </span>
        <span class="privacy-label">Runs on your device</span>
      </a>

      <button
        type="button"
        class={['icon-btn header-icon-btn', theme === 'dark' ? 'is-sun' : 'is-moon']}
        aria-label={toggleThemeLabel}
        title={toggleThemeLabel}
        onclick={onToggleTheme}
      >
        {#if theme === 'dark'}
          <DuotoneIcon name="theme-light" size={19} />
        {:else}
          <DuotoneIcon name="theme-dark" size={19} />
        {/if}
      </button>
    </div>
  </div>
</header>

{#snippet textIcon()}
  <DuotoneIcon name="text" size={16} />
{/snippet}

{#snippet codeIcon()}
  <DuotoneIcon name="code" size={16} />
{/snippet}

<style>
  .app-header {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background-color: var(--header);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--rim-highlight);
  }

  @media (prefers-reduced-transparency: no-preference) and (forced-colors: none) {
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .app-header {
        background-color: var(--header-glass);
        -webkit-backdrop-filter: blur(10px) saturate(1.15);
        backdrop-filter: blur(10px) saturate(1.15);
      }
    }
  }

  .header-inner {
    max-width: var(--container-max);
    margin: 0 auto;
    min-height: var(--header-height);
    padding: var(--space-2) var(--space-6);
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--space-4);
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
    font-size: 1.25rem;
    letter-spacing: -0.025em;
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
    gap: 0.4375rem;
    padding: 0.4375rem 0.75rem;
    border-radius: var(--radius-sm);
    font-size: 0.84375rem;
    font-weight: 500;
    color: var(--text-muted);
    background-color: transparent;
    white-space: nowrap;
    transition:
      color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard);
  }

  .privacy-icon {
    display: inline-flex;
    color: var(--accent);
  }

  .privacy-indicator:hover {
    color: var(--text);
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
    text-decoration: none;
  }

  .privacy-indicator.active {
    color: var(--accent);
    background-color: var(--accent-soft);
  }

  .header-icon-btn {
    width: 2.375rem;
    height: 2.375rem;
    border-radius: var(--radius-sm);
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
    color: var(--text-muted);
    transition:
      color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .header-icon-btn.is-sun:hover {
    color: var(--accent-punctuation);
    background-color: var(--accent-punctuation-soft);
  }

  .header-icon-btn.is-moon:hover {
    color: var(--accent-code);
    background-color: var(--accent-code-soft);
  }

  @media (max-width: 719.98px) {
    .header-inner {
      grid-template-columns: 1fr auto;
      grid-template-areas:
        'brand actions'
        'mode mode';
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      min-height: auto;
    }

    .brand-link {
      grid-area: brand;
    }

    .wordmark {
      font-size: 1.125rem;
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
    }

    .header-icon-btn {
      width: var(--touch-target);
      height: var(--touch-target);
    }
  }
</style>
