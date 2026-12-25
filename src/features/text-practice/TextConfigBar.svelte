<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import type { TextDifficulty, TextPracticeConfig, TextTestFormat } from '../../core/index.ts';
  import type { TextCategory } from '../../content/registry.ts';
  import DuotoneIcon from '../../shared/components/DuotoneIcon.svelte';
  import SegmentedControl from '../../shared/components/SegmentedControl.svelte';
  import {
    TEXT_DIFFICULTY_OPTIONS,
    TEXT_DURATION_PRESETS,
    TEXT_FORMAT_OPTIONS,
    TEXT_WORD_PRESETS,
    categorySupportsModifiers,
    clampCustomDuration,
    clampCustomWordCount,
    formatDurationLabel,
    formatSupportsDuration,
  } from './config.ts';

  const CONTENT_SELECT_OPTIONS: ReadonlyArray<{ id: TextCategory; label: string }> = [
    { id: 'words', label: 'Random words' },
    { id: 'sentences', label: 'Sentences' },
    { id: 'paragraphs', label: 'Paragraphs' },
    { id: 'quotes', label: 'Quotes' },
    { id: 'numbers', label: 'Number drills' },
    { id: 'punctuation', label: 'Punctuation drills' },
    { id: 'symbols', label: 'Symbol drills' },
    { id: 'capitalization', label: 'Capitalization drills' },
    { id: 'weak-keys', label: 'Weak keys' },
    { id: 'custom', label: 'Custom text' },
  ];

  const FORMAT_TOOLTIPS: Record<TextTestFormat, string> = {
    time: 'Type until the countdown reaches zero',
    words: 'Type a fixed number of words',
    completion: 'Finish the full selected passage or drill',
    zen: 'Untimed free typing with no preset target',
    exam: 'Fixed-duration exam-style passage without pausing',
  };

  interface Props {
    config: TextPracticeConfig;
    isActive: boolean;
    hasWeakChars: boolean;
    onUpdate: (patch: Partial<TextPracticeConfig>) => void;
    onOpenCustom: () => void;
  }

  let { config, isActive, hasWeakChars, onUpdate, onOpenCustom }: Props = $props();
  let showCustomTarget = $state(false);
  let customTargetValue = $state('');
  let customTargetError = $state('');

  const showModifiers = $derived(
    config.format !== 'zen' &&
      config.format !== 'exam' &&
      categorySupportsModifiers(config.category as TextCategory)
  );
  const showDifficulty = $derived(config.format !== 'zen' && config.category !== 'custom');
  const showSecondRow = $derived(config.format !== 'zen' && config.format !== 'exam');

  const difficultyAccentMap: Record<
    TextDifficulty,
    { accent: string; accentSoft: string; accentEdge: string }
  > = {
    easy: {
      accent: 'var(--accent-diff-easy)',
      accentSoft: 'var(--accent-diff-easy-soft)',
      accentEdge: 'var(--accent-diff-easy-edge)',
    },
    normal: {
      accent: 'var(--accent-diff-medium)',
      accentSoft: 'var(--accent-diff-medium-soft)',
      accentEdge: 'var(--accent-diff-medium-edge)',
    },
    hard: {
      accent: 'var(--accent-diff-hard)',
      accentSoft: 'var(--accent-diff-hard-soft)',
      accentEdge: 'var(--accent-diff-hard-edge)',
    },
    expert: {
      accent: 'var(--accent-diff-expert)',
      accentSoft: 'var(--accent-diff-expert-soft)',
      accentEdge: 'var(--accent-diff-expert-edge)',
    },
  };

  const difficultyOptions = TEXT_DIFFICULTY_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
    ...difficultyAccentMap[item.id],
  }));

  const primaryDurationPresets = [15, 30, 60, 120] as const;
  const primaryWordPresets = [10, 25, 50, 100] as const;
  const isCustomDurationSelected = $derived(
    formatSupportsDuration(config.format) &&
      config.durationSeconds !== undefined &&
      !primaryDurationPresets.includes(config.durationSeconds as 15 | 30 | 60 | 120)
  );
  const isCustomWordSelected = $derived(
    config.format === 'words' &&
      config.wordCount !== undefined &&
      !primaryWordPresets.includes(config.wordCount as 10 | 25 | 50 | 100)
  );

  function selectFormat(format: TextTestFormat): void {
    showCustomTarget = false;
    customTargetError = '';
    onUpdate({ format });
  }

  function handleCategoryChange(event: Event): void {
    const nextCategory = (event.currentTarget as HTMLSelectElement).value as TextCategory;
    if (nextCategory === 'custom') {
      onUpdate({ category: nextCategory });
      onOpenCustom();
      return;
    }
    onUpdate({ category: nextCategory });
  }

  function handleDifficultyChange(nextDifficulty: TextDifficulty): void {
    onUpdate({ difficulty: nextDifficulty });
  }

  function applyCustomTarget(event: SubmitEvent): void {
    event.preventDefault();
    // Svelte coerces bind:value on <input type="number"> to a number at runtime.
    const parsed = Number.parseInt(String(customTargetValue).trim(), 10);
    if (formatSupportsDuration(config.format)) {
      const valid = clampCustomDuration(parsed);
      if (valid === null) {
        customTargetError = 'Enter 10 to 3600 seconds.';
        return;
      }
      customTargetError = '';
      showCustomTarget = false;
      onUpdate({ durationSeconds: valid });
      return;
    }
    if (config.format === 'words') {
      const valid = clampCustomWordCount(parsed);
      if (valid === null) {
        customTargetError = 'Enter 5 to 1000 words.';
        return;
      }
      customTargetError = '';
      showCustomTarget = false;
      onUpdate({ wordCount: valid });
    }
  }
</script>

<div class={['toolbar-wrap', isActive && 'active-session']}>
  <div class="toolbar" role="toolbar" aria-label="Practice configuration">
    <div class="tb-row primary-row">
      <div class="tb-group" role="group" aria-label="Practice format">
        <span class="tb-group-label" aria-hidden="true">Format</span>
        {#each TEXT_FORMAT_OPTIONS as opt (opt.id)}
          <button
            type="button"
            class={['tb-btn', config.format === opt.id && 'active']}
            aria-pressed={config.format === opt.id}
            title={FORMAT_TOOLTIPS[opt.id]}
            onclick={() => selectFormat(opt.id)}
          >
            {opt.label}
          </button>
        {/each}
      </div>

      {#if formatSupportsDuration(config.format)}
        <span class="tb-sep" aria-hidden="true"></span>
        <div class="tb-group" role="group" aria-label="Session duration">
          <span class="tb-group-label" aria-hidden="true">Target</span>
          {#each primaryDurationPresets as seconds (seconds)}
            <button
              type="button"
              class={['tb-btn tabular-nums', config.durationSeconds === seconds && 'active']}
              aria-pressed={config.durationSeconds === seconds}
              title={`Practice for ${formatDurationLabel(seconds)}`}
              onclick={() => {
                showCustomTarget = false;
                onUpdate({ durationSeconds: seconds });
              }}
            >
              {formatDurationLabel(seconds)}
            </button>
          {/each}
          <button
            type="button"
            class={[
              'tb-btn icon-only tabular-nums',
              (showCustomTarget || isCustomDurationSelected) && 'active',
            ]}
            aria-label="Choose more durations or enter a custom duration"
            aria-expanded={showCustomTarget}
            title="More durations or custom duration"
            onclick={() => {
              showCustomTarget = !showCustomTarget;
              customTargetValue = String(config.durationSeconds ?? 180);
              customTargetError = '';
            }}
          >
            {#if isCustomDurationSelected && config.durationSeconds !== undefined}
              {formatDurationLabel(config.durationSeconds)}
            {:else}
              <DuotoneIcon name="sliders" size={16} />
            {/if}
          </button>
        </div>
      {:else if config.format === 'words'}
        <span class="tb-sep" aria-hidden="true"></span>
        <div class="tb-group" role="group" aria-label="Target word count">
          <span class="tb-group-label" aria-hidden="true">Target</span>
          {#each primaryWordPresets as count (count)}
            <button
              type="button"
              class={['tb-btn tabular-nums', config.wordCount === count && 'active']}
              aria-pressed={config.wordCount === count}
              title={`Type ${count} words`}
              onclick={() => {
                showCustomTarget = false;
                onUpdate({ wordCount: count });
              }}
            >
              {count}
            </button>
          {/each}
          <button
            type="button"
            class={[
              'tb-btn icon-only tabular-nums',
              (showCustomTarget || isCustomWordSelected) && 'active',
            ]}
            aria-label="Choose more word counts or enter a custom word count"
            aria-expanded={showCustomTarget}
            title="More word counts or custom word count"
            onclick={() => {
              showCustomTarget = !showCustomTarget;
              customTargetValue = String(config.wordCount ?? 200);
              customTargetError = '';
            }}
          >
            {#if isCustomWordSelected && config.wordCount !== undefined}
              {config.wordCount}
            {:else}
              <DuotoneIcon name="sliders" size={16} />
            {/if}
          </button>
        </div>
      {/if}
    </div>

    {#if showSecondRow}
      <div class="tb-row secondary-row">
        <div class="tb-labeled-control">
          <span class="tb-group-label" aria-hidden="true">Content</span>
          <label
            class="select-wrap"
            title={hasWeakChars
              ? 'Choose practice content type'
              : 'Complete a session first to unlock Weak keys'}
          >
            <span class="sr-only">Practice content</span>
            <select
              class="tb-select"
              value={config.category}
              aria-label="Content category"
              onchange={handleCategoryChange}
            >
              {#each CONTENT_SELECT_OPTIONS as cat (cat.id)}
                <option value={cat.id}>{cat.label}</option>
              {/each}
            </select>
            <ChevronDown size={15} class="select-chevron" aria-hidden="true" />
          </label>
        </div>

        {#if showModifiers}
          <div class="modifier-group" role="group" aria-label="Add to random words">
            <span class="tb-group-label" aria-hidden="true">Include</span>
            <button
              type="button"
              class={['mod-btn mod-punctuation', config.includePunctuation && 'selected']}
              aria-pressed={config.includePunctuation}
              title="Add punctuation to generated random words"
              onclick={() => onUpdate({ includePunctuation: !config.includePunctuation })}
            >
              <span class="mod-icon">
                <DuotoneIcon name="punctuation" size={16} />
              </span>
              <span>Punctuation</span>
              <span class="mod-dot" aria-hidden="true"></span>
            </button>
            <button
              type="button"
              class={['mod-btn mod-numbers', config.includeNumbers && 'selected']}
              aria-pressed={config.includeNumbers}
              title="Add numbers to generated random words"
              onclick={() => onUpdate({ includeNumbers: !config.includeNumbers })}
            >
              <span class="mod-icon">
                <DuotoneIcon name="numbers" size={16} />
              </span>
              <span>Numbers</span>
              <span class="mod-dot" aria-hidden="true"></span>
            </button>
            <button
              type="button"
              class={['mod-btn mod-symbols', config.includeSymbols && 'selected']}
              aria-pressed={config.includeSymbols}
              title="Add symbols to generated random words"
              onclick={() => onUpdate({ includeSymbols: !config.includeSymbols })}
            >
              <span class="mod-icon">
                <DuotoneIcon name="symbols" size={16} />
              </span>
              <span>Symbols</span>
              <span class="mod-dot" aria-hidden="true"></span>
            </button>
            <button
              type="button"
              class={['mod-btn mod-capitalization', config.includeCapitalization && 'selected']}
              aria-pressed={Boolean(config.includeCapitalization)}
              title="Add proper nouns, acronyms, and mixed-case words to random words"
              onclick={() => onUpdate({ includeCapitalization: !config.includeCapitalization })}
            >
              <span class="mod-icon">
                <DuotoneIcon name="capitalization" size={16} />
              </span>
              <span>Capitalization</span>
              <span class="mod-dot" aria-hidden="true"></span>
            </button>
          </div>
        {/if}

        {#if showDifficulty}
          <div class="tb-labeled-control difficulty-slot">
            <span class="tb-group-label" aria-hidden="true">Difficulty</span>
            <SegmentedControl
              ariaLabel="Difficulty"
              value={config.difficulty}
              compact
              options={difficultyOptions}
              onChange={handleDifficultyChange}
            />
          </div>
        {/if}
      </div>
    {/if}
  </div>

  {#if showCustomTarget && (formatSupportsDuration(config.format) || config.format === 'words')}
    <div class="target-popover" role="region" aria-label="Custom target">
      <div class="popover-presets">
        {#if formatSupportsDuration(config.format)}
          {#each TEXT_DURATION_PRESETS as seconds (seconds)}
            <button
              type="button"
              class={['popover-btn tabular-nums', config.durationSeconds === seconds && 'active']}
              onclick={() => {
                showCustomTarget = false;
                onUpdate({ durationSeconds: seconds });
              }}
            >
              {formatDurationLabel(seconds)}
            </button>
          {/each}
        {:else}
          {#each TEXT_WORD_PRESETS as count (count)}
            <button
              type="button"
              class={['popover-btn tabular-nums', config.wordCount === count && 'active']}
              onclick={() => {
                showCustomTarget = false;
                onUpdate({ wordCount: count });
              }}
            >
              {count}
            </button>
          {/each}
        {/if}
      </div>
      <form class="popover-form" onsubmit={applyCustomTarget}>
        <label class="custom-label" for="custom-target-input">
          {formatSupportsDuration(config.format) ? 'Custom seconds' : 'Custom words'}
        </label>
        <input
          id="custom-target-input"
          type="number"
          inputmode="numeric"
          class="custom-input tabular-nums"
          bind:value={customTargetValue}
        />
        <button type="submit" class="popover-apply">Apply</button>
        {#if customTargetError}
          <span class="custom-error" role="alert">{customTargetError}</span>
        {/if}
      </form>
    </div>
  {/if}
</div>

<style>
  .toolbar-wrap {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }

  .toolbar {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    max-width: 100%;
  }

  .tb-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.375rem 0.5rem;
    max-width: 100%;
  }

  .primary-row {
    padding: 0.25rem 0.375rem;
    border-radius: var(--radius-md);
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
    transition:
      background-color var(--duration-base) var(--ease-standard),
      box-shadow var(--duration-base) var(--ease-standard);
  }

  .secondary-row {
    gap: var(--space-2) var(--space-3);
    padding: 0.125rem 0;
  }

  /* Soften rail chrome during active typing while keeping labels at full legibility */
  .toolbar-wrap.active-session .primary-row {
    background-color: var(--surface-toolbar-quiet);
    box-shadow: none;
  }

  .toolbar-wrap.active-session:hover .primary-row,
  .toolbar-wrap.active-session:focus-within .primary-row {
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
  }

  .tb-group,
  .modifier-group,
  .tb-labeled-control {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
  }

  .tb-labeled-control {
    gap: 0.4375rem;
  }

  .tb-group-label {
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-subtle);
    padding: 0 0.25rem 0 0.375rem;
    user-select: none;
    white-space: nowrap;
  }

  .modifier-group {
    gap: var(--space-2);
  }

  .tb-sep {
    width: 1px;
    height: 1.25rem;
    background-color: var(--border-strong);
    margin: 0 0.125rem;
  }

  .tb-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-height: 2.25rem;
    padding: 0 0.875rem;
    border-radius: calc(var(--radius-md) - 3px);
    border: 1px solid transparent;
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--text-muted);
    white-space: nowrap;
    transition:
      color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .tb-btn.icon-only {
    min-width: 2.375rem;
    padding: 0 0.5625rem;
  }

  .tb-btn:hover {
    color: var(--text);
    background-color: var(--surface-hover);
  }

  .tb-btn.active {
    color: var(--accent);
    background-color: var(--surface);
    background-image: var(--material-skin);
    border-color: var(--border-quiet);
    font-weight: 600;
    box-shadow: var(--control-shadow);
  }

  .tb-btn:active {
    transform: scale(0.98);
  }

  /* Modern tonal modifier buttons with functional accent hues (constant geometry when toggled) */
  .mod-punctuation {
    --mod-accent: var(--accent-punctuation);
    --mod-soft: var(--accent-punctuation-soft);
    --mod-edge: var(--accent-punctuation-edge);
  }

  .mod-numbers {
    --mod-accent: var(--accent-numbers);
    --mod-soft: var(--accent-numbers-soft);
    --mod-edge: var(--accent-numbers-edge);
  }

  .mod-symbols {
    --mod-accent: var(--accent-symbols);
    --mod-soft: var(--accent-symbols-soft);
    --mod-edge: var(--accent-symbols-edge);
  }

  .mod-capitalization {
    --mod-accent: var(--accent-capitalization);
    --mod-soft: var(--accent-capitalization-soft);
    --mod-edge: var(--accent-capitalization-edge);
  }

  .mod-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4375rem;
    min-height: 2.375rem;
    padding: 0 0.875rem;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
    font-size: var(--text-sm);
    font-weight: 550;
    color: var(--text-muted);
    white-space: nowrap;
    transition:
      color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .mod-icon {
    display: inline-flex;
    align-items: center;
    color: var(--mod-accent);
    opacity: 0.9;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }

  .mod-btn:hover {
    color: var(--text);
    background-color: var(--surface);
    box-shadow: var(--control-shadow);
  }

  .mod-btn:hover .mod-icon,
  .mod-btn.selected .mod-icon {
    opacity: 1;
  }

  .mod-btn:active {
    transform: scale(0.98);
    box-shadow: var(--well-shadow);
  }

  .mod-btn.selected {
    color: var(--mod-accent);
    background-color: var(--mod-soft);
    border-color: var(--mod-edge);
    box-shadow: var(--tonal-shadow);
  }

  .mod-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: var(--radius-pill);
    border: 1.5px solid var(--border-strong);
    background-color: transparent;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-standard);
  }

  .mod-btn.selected .mod-dot {
    background-color: var(--mod-accent);
    border-color: var(--mod-accent);
    transform: scale(1.08);
  }

  .select-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }

  .tb-select {
    appearance: none;
    field-sizing: content;
    min-height: 2.375rem;
    padding: 0 2.125rem 0 0.875rem;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
    color: var(--text);
    font-family: inherit;
    font-size: var(--text-sm);
    font-weight: 550;
    cursor: pointer;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard);
  }

  .tb-select:hover {
    background-color: var(--surface);
    box-shadow: var(--control-shadow);
  }

  .tb-select:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .select-wrap :global(.select-chevron) {
    position: absolute;
    right: 0.625rem;
    pointer-events: none;
    color: var(--text-muted);
  }

  .difficulty-slot {
    display: inline-flex;
    max-width: 100%;
  }

  .target-popover {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3) var(--space-5);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background-color: var(--surface-elevated);
    border: 1px solid var(--border-strong);
    box-shadow: var(--surface-shadow);
  }

  @media (prefers-reduced-transparency: no-preference) and (forced-colors: none) {
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .target-popover {
        -webkit-backdrop-filter: blur(12px);
        backdrop-filter: blur(12px);
      }
    }
  }

  .popover-presets,
  .popover-form {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .popover-btn {
    min-height: 2.125rem;
    padding: 0 0.75rem;
    border-radius: var(--radius-sm);
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .popover-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text);
  }

  .popover-btn.active {
    background-color: var(--accent-soft);
    color: var(--accent);
    font-weight: 600;
  }

  .custom-label {
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .custom-input {
    width: 5.5rem;
    min-height: 2.125rem;
    padding: 0 0.5625rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
    color: var(--text);
    font-size: var(--text-sm);
  }

  .popover-apply {
    min-height: 2.125rem;
    padding: 0 var(--space-4);
    border-radius: var(--radius-sm);
    background-color: var(--button);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .custom-error {
    font-size: var(--text-xs);
    color: var(--danger);
  }

  @media (max-width: 900px) {
    .tb-sep {
      display: none;
    }

    .primary-row {
      padding: var(--space-2);
      gap: var(--space-2);
    }
  }

  @media (max-width: 719.98px) {
    .toolbar,
    .primary-row {
      width: 100%;
    }

    .tb-group-label {
      display: none;
    }

    .tb-btn {
      min-height: 2.25rem;
      padding: 0 0.625rem;
      font-size: 0.8125rem;
    }

    .modifier-group {
      gap: 0.375rem;
    }

    .mod-btn {
      min-height: 2.25rem;
      padding: 0 0.5rem;
      gap: 0.3125rem;
      font-size: 0.8125rem;
    }

    .tb-select {
      min-height: 2.25rem;
      font-size: 0.8125rem;
    }
  }
</style>
