<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import type { CodeDifficulty, CodePracticeConfig, CodeTestFormat } from '../../core/index.ts';
  import { getConstructsForLanguage } from '../../content/code/constructRegistry.ts';
  import { CODE_LANGUAGE_GROUPS, getCodeLanguagesMeta } from '../../content/code/meta.ts';
  import type {
    CodeExercise,
    CodeFocusMode,
    CodeLanguageId,
    CodeLanguageSelection,
  } from '../../content/code/types.ts';
  import DuotoneIcon from '../../shared/components/DuotoneIcon.svelte';
  import SegmentedControl from '../../shared/components/SegmentedControl.svelte';
  import {
    CODE_DIFFICULTY_OPTIONS,
    CODE_DURATION_PRESETS,
    CODE_EXERCISE_PRESETS,
    CODE_FORMAT_OPTIONS,
    CODE_LINE_PRESETS,
    clampCodeDuration,
    clampExerciseCount,
    clampLineCount,
    formatCodeDuration,
  } from './config.ts';

  interface Props {
    config: CodePracticeConfig;
    isActive: boolean;
    availableExercises: readonly CodeExercise[];
    selectedExerciseId: string | null;
    isCustomMode: boolean;
    symbolDrill: boolean;
    focusMode: CodeFocusMode;
    topicConstructId: string | null;
    onUpdate: (patch: Partial<CodePracticeConfig>) => void;
    onSelectExercise: (exerciseId: string | null) => void;
    onChangeFocusMode: (mode: CodeFocusMode) => void;
    onChangeTopic: (constructId: string | null) => void;
    onToggleSymbolDrill: () => void;
    onOpenCustom: () => void;
  }

  let {
    config,
    isActive,
    availableExercises,
    selectedExerciseId,
    isCustomMode,
    symbolDrill,
    focusMode,
    topicConstructId,
    onUpdate,
    onSelectExercise,
    onChangeFocusMode,
    onChangeTopic,
    onToggleSymbolDrill,
    onOpenCustom,
  }: Props = $props();

  let showCustomTarget = $state(false);
  let customTargetValue = $state('');
  let customTargetError = $state('');

  const allLanguages = getCodeLanguagesMeta();
  const primaryDurationPresets = [30, 60, 120, 180] as const;

  const showDifficulty = $derived(config.format !== 'zen' && !isCustomMode);
  const showFocusSelect = $derived(config.format !== 'zen' && !isCustomMode && !symbolDrill);
  const availableTopics = $derived(
    config.language === 'mixed' ? [] : getConstructsForLanguage(config.language as CodeLanguageId)
  );
  const showTopicSelect = $derived(
    showFocusSelect && focusMode === 'topic' && availableTopics.length > 0
  );
  const showExerciseSelect = $derived(
    config.format === 'completion' &&
      !isCustomMode &&
      !symbolDrill &&
      config.language !== 'mixed' &&
      focusMode !== 'topic'
  );
  const showTargetGroup = $derived(
    config.format === 'time' || config.format === 'exercises' || config.format === 'lines'
  );

  const isCustomDurationSelected = $derived(
    config.format === 'time' &&
      config.durationSeconds !== undefined &&
      !primaryDurationPresets.includes(config.durationSeconds as 30 | 60 | 120 | 180)
  );
  const isCustomExerciseSelected = $derived(
    config.format === 'exercises' &&
      config.exerciseCount !== undefined &&
      !CODE_EXERCISE_PRESETS.includes(config.exerciseCount as 1 | 2 | 3 | 5)
  );
  const isCustomLineSelected = $derived(
    config.format === 'lines' &&
      config.lineCount !== undefined &&
      !CODE_LINE_PRESETS.includes(config.lineCount as 10 | 20 | 40 | 80)
  );

  const difficultyOptions = CODE_DIFFICULTY_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
    accent: item.accent,
    accentSoft: item.accentSoft,
    accentEdge: item.accentEdge,
  }));

  function selectFormat(format: CodeTestFormat): void {
    showCustomTarget = false;
    customTargetError = '';
    onUpdate({ format });
  }

  function handleLanguageChange(event: Event): void {
    const nextLanguage = (event.currentTarget as HTMLSelectElement).value as CodeLanguageSelection;
    onUpdate({ language: nextLanguage, category: 'exercises' });
  }

  function handleDifficultyChange(nextDifficulty: CodeDifficulty): void {
    onUpdate({ difficulty: nextDifficulty });
  }

  function handleExerciseChange(event: Event): void {
    const val = (event.currentTarget as HTMLSelectElement).value;
    onSelectExercise(val === '__random__' ? null : val);
  }

  function applyCustomTarget(event: SubmitEvent): void {
    event.preventDefault();
    const parsed = Number.parseInt(String(customTargetValue).trim(), 10);
    if (config.format === 'time') {
      const valid = clampCodeDuration(parsed);
      if (valid === null) {
        customTargetError = 'Enter 10 to 3600 seconds.';
        return;
      }
      customTargetError = '';
      showCustomTarget = false;
      onUpdate({ durationSeconds: valid });
      return;
    }
    if (config.format === 'exercises') {
      const valid = clampExerciseCount(parsed);
      if (valid === null) {
        customTargetError = 'Enter 1 to 100 exercises.';
        return;
      }
      customTargetError = '';
      showCustomTarget = false;
      onUpdate({ exerciseCount: valid });
      return;
    }
    if (config.format === 'lines') {
      const valid = clampLineCount(parsed);
      if (valid === null) {
        customTargetError = 'Enter 1 to 500 lines.';
        return;
      }
      customTargetError = '';
      showCustomTarget = false;
      onUpdate({ lineCount: valid });
    }
  }
</script>

<div class={['toolbar-wrap', isActive && 'active-session']}>
  <div class="toolbar" role="toolbar" aria-label="Code practice configuration">
    <div class="tb-row primary-row">
      <div class="tb-group" role="group" aria-label="Practice format">
        <span class="tb-group-label" aria-hidden="true">Format</span>
        {#each CODE_FORMAT_OPTIONS as opt (opt.id)}
          <button
            type="button"
            class={['tb-btn', config.format === opt.id && 'active']}
            aria-pressed={config.format === opt.id}
            title={opt.tooltip}
            onclick={() => selectFormat(opt.id)}
          >
            {opt.label}
          </button>
        {/each}
      </div>

      {#if showTargetGroup}
        <span class="tb-sep" aria-hidden="true"></span>
        {#if config.format === 'time'}
          <div class="tb-group" role="group" aria-label="Session duration">
            <span class="tb-group-label" aria-hidden="true">Target</span>
            {#each primaryDurationPresets as seconds (seconds)}
              <button
                type="button"
                class={['tb-btn tabular-nums', config.durationSeconds === seconds && 'active']}
                aria-pressed={config.durationSeconds === seconds}
                title={`Practice for ${formatCodeDuration(seconds)}`}
                onclick={() => {
                  showCustomTarget = false;
                  onUpdate({ durationSeconds: seconds });
                }}
              >
                {formatCodeDuration(seconds)}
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
                {formatCodeDuration(config.durationSeconds)}
              {:else}
                <DuotoneIcon name="sliders" size={16} />
              {/if}
            </button>
          </div>
        {:else if config.format === 'exercises'}
          <div class="tb-group" role="group" aria-label="Exercise count">
            <span class="tb-group-label" aria-hidden="true">Target</span>
            {#each CODE_EXERCISE_PRESETS as count (count)}
              <button
                type="button"
                class={['tb-btn tabular-nums', config.exerciseCount === count && 'active']}
                aria-pressed={config.exerciseCount === count}
                title={`Type ${count} ${count === 1 ? 'exercise' : 'exercises'}`}
                onclick={() => {
                  showCustomTarget = false;
                  onUpdate({ exerciseCount: count });
                }}
              >
                {count}
              </button>
            {/each}
            <button
              type="button"
              class={[
                'tb-btn icon-only tabular-nums',
                (showCustomTarget || isCustomExerciseSelected) && 'active',
              ]}
              aria-label="Enter a custom exercise count"
              aria-expanded={showCustomTarget}
              title="Custom exercise count"
              onclick={() => {
                showCustomTarget = !showCustomTarget;
                customTargetValue = String(config.exerciseCount ?? 3);
                customTargetError = '';
              }}
            >
              {#if isCustomExerciseSelected && config.exerciseCount !== undefined}
                {config.exerciseCount}
              {:else}
                <DuotoneIcon name="sliders" size={16} />
              {/if}
            </button>
          </div>
        {:else if config.format === 'lines'}
          <div class="tb-group" role="group" aria-label="Line count">
            <span class="tb-group-label" aria-hidden="true">Target</span>
            {#each CODE_LINE_PRESETS as count (count)}
              <button
                type="button"
                class={['tb-btn tabular-nums', config.lineCount === count && 'active']}
                aria-pressed={config.lineCount === count}
                title={`Type ${count} lines of code`}
                onclick={() => {
                  showCustomTarget = false;
                  onUpdate({ lineCount: count });
                }}
              >
                {count}
              </button>
            {/each}
            <button
              type="button"
              class={[
                'tb-btn icon-only tabular-nums',
                (showCustomTarget || isCustomLineSelected) && 'active',
              ]}
              aria-label="Enter a custom line count"
              aria-expanded={showCustomTarget}
              title="Custom line count"
              onclick={() => {
                showCustomTarget = !showCustomTarget;
                customTargetValue = String(config.lineCount ?? 20);
                customTargetError = '';
              }}
            >
              {#if isCustomLineSelected && config.lineCount !== undefined}
                {config.lineCount}
              {:else}
                <DuotoneIcon name="sliders" size={16} />
              {/if}
            </button>
          </div>
        {/if}
      {/if}
    </div>

    <div class="tb-row secondary-row">
      <div class="tb-labeled-control">
        <span class="tb-group-label" aria-hidden="true">Language</span>
        <label class="select-wrap" title="Choose a programming language or Mixed practice">
          <span class="sr-only">Programming language</span>
          <select
            class="tb-select"
            value={config.language}
            aria-label="Programming language"
            onchange={handleLanguageChange}
          >
            <option value="mixed">Mixed (all 18)</option>
            {#each CODE_LANGUAGE_GROUPS as group (group)}
              <optgroup label={group}>
                {#each allLanguages.filter((l) => l.group === group) as lang (lang.id)}
                  <option value={lang.id}>{lang.name}</option>
                {/each}
              </optgroup>
            {/each}
          </select>
          <ChevronDown size={15} class="select-chevron" aria-hidden="true" />
        </label>
      </div>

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

      {#if showFocusSelect}
        <div class="tb-labeled-control">
          <span class="tb-group-label" aria-hidden="true">Focus</span>
          <label class="select-wrap" title="Choose how exercises are selected">
            <span class="sr-only">Practice focus</span>
            <select
              class="tb-select"
              value={focusMode}
              aria-label="Practice focus"
              onchange={(event) => {
                const next = (event.currentTarget as HTMLSelectElement).value as CodeFocusMode;
                onChangeFocusMode(next);
              }}
            >
              <option value="mixed">Mixed</option>
              <option value="topic">Topic</option>
              <option value="weak-keys">Weak keys</option>
              <option value="adaptive">Adaptive</option>
            </select>
            <ChevronDown size={15} class="select-chevron" aria-hidden="true" />
          </label>
        </div>
      {/if}

      {#if showTopicSelect}
        <div class="tb-labeled-control">
          <span class="tb-group-label" aria-hidden="true">Topic</span>
          <label class="select-wrap" title="Choose a language-specific syntax construct">
            <span class="sr-only">Syntax topic</span>
            <select
              class="tb-select exercise-select"
              value={topicConstructId ?? availableTopics[0]?.id ?? ''}
              aria-label="Syntax topic"
              onchange={(event) => {
                const val = (event.currentTarget as HTMLSelectElement).value;
                onChangeTopic(val || null);
              }}
            >
              {#each availableTopics as topic (topic.id)}
                <option value={topic.id}>{topic.label}</option>
              {/each}
            </select>
            <ChevronDown size={15} class="select-chevron" aria-hidden="true" />
          </label>
        </div>
      {/if}

      {#if showExerciseSelect}
        <div class="tb-labeled-control">
          <span class="tb-group-label" aria-hidden="true">Exercise</span>
          <label class="select-wrap" title="Choose a specific exercise or Random">
            <span class="sr-only">Exercise selection</span>
            <select
              class="tb-select exercise-select"
              value={selectedExerciseId ?? '__random__'}
              aria-label="Exercise"
              onchange={handleExerciseChange}
            >
              <option value="__random__">Random</option>
              {#each availableExercises as ex (ex.id)}
                <option value={ex.id}>{ex.title}</option>
              {/each}
            </select>
            <ChevronDown size={15} class="select-chevron" aria-hidden="true" />
          </label>
        </div>
      {/if}

      {#if config.format !== 'zen' && !isCustomMode}
        <button
          type="button"
          class={['mod-btn symbol-drill-btn', symbolDrill && 'selected']}
          aria-pressed={symbolDrill}
          title="Focus on programming symbols, brackets, operators, and escapes in real code context"
          onclick={onToggleSymbolDrill}
        >
          <span class="mod-icon symbol-icon">
            <DuotoneIcon name="symbols" size={16} />
          </span>
          <span>Symbols</span>
          <span class="mod-dot" aria-hidden="true"></span>
        </button>
      {/if}

      <button
        type="button"
        class={['mod-btn custom-btn', isCustomMode && 'selected']}
        aria-pressed={isCustomMode}
        title="Paste your own code to practice locally (never executed or uploaded)"
        onclick={onOpenCustom}
      >
        <span class="mod-icon">
          <DuotoneIcon name="edit" size={16} />
        </span>
        <span>Custom code</span>
      </button>
    </div>
  </div>

  {#if showCustomTarget && showTargetGroup}
    <div class="target-popover" role="region" aria-label="Custom target">
      {#if config.format === 'time'}
        <div class="popover-presets">
          {#each CODE_DURATION_PRESETS as seconds (seconds)}
            <button
              type="button"
              class={['popover-btn tabular-nums', config.durationSeconds === seconds && 'active']}
              onclick={() => {
                showCustomTarget = false;
                onUpdate({ durationSeconds: seconds });
              }}
            >
              {formatCodeDuration(seconds)}
            </button>
          {/each}
        </div>
      {/if}
      <form class="popover-form" onsubmit={applyCustomTarget}>
        <label class="custom-label" for="code-custom-target-input">
          {config.format === 'time'
            ? 'Custom seconds'
            : config.format === 'exercises'
              ? 'Custom exercises'
              : 'Custom lines'}
        </label>
        <input
          id="code-custom-target-input"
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
    color: var(--accent-code);
    background-color: var(--surface);
    background-image: var(--material-skin);
    border-color: var(--accent-code-edge);
    font-weight: 600;
    box-shadow: var(--control-shadow);
  }

  .tb-btn:active {
    transform: scale(0.98);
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
    color: var(--accent-code);
  }

  .mod-btn:hover {
    color: var(--text);
    background-color: var(--surface);
    box-shadow: var(--control-shadow);
  }

  .mod-btn.symbol-drill-btn .symbol-icon {
    color: var(--accent-symbols);
  }

  .mod-btn.symbol-drill-btn.selected {
    color: var(--accent-symbols);
    background-color: var(--accent-symbols-soft);
    border-color: var(--accent-symbols-edge);
  }

  .mod-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: var(--radius-pill);
    border: 1.5px solid var(--border-strong);
    background-color: transparent;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard);
  }

  .mod-btn.symbol-drill-btn.selected .mod-dot {
    background-color: var(--accent-symbols);
    border-color: var(--accent-symbols);
  }

  .mod-btn.selected {
    color: var(--accent-code);
    background-color: var(--accent-code-soft);
    border-color: var(--accent-code-edge);
  }

  .mod-btn:active {
    transform: scale(0.98);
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
    max-width: 14rem;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard);
  }

  .exercise-select {
    max-width: 15rem;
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
    background-color: var(--accent-code-soft);
    color: var(--accent-code);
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

  @media (max-width: 960px) {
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

    .tb-btn,
    .mod-btn,
    .tb-select {
      min-height: 2.25rem;
      padding: 0 0.625rem;
      font-size: 0.8125rem;
    }

    .tb-select {
      padding-right: 1.875rem;
      max-width: 12rem;
    }
  }
</style>
