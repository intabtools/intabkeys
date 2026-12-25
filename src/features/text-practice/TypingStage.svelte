<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import {
    isPauseAllowed,
    roundForDisplay,
    type CharacterState,
    type SessionSnapshot,
    type TextPracticeConfig,
  } from '../../core/index.ts';
  import type { TextAttribution } from '../../content/registry.ts';
  import type { BrowserInputAdapter } from '../../platform/keyboard/inputAdapter.ts';
  import DuotoneIcon from '../../shared/components/DuotoneIcon.svelte';

  interface WordGroup {
    readonly key: number;
    readonly chars: readonly CharacterState[];
    readonly separator: CharacterState | null;
  }

  interface Props {
    config: TextPracticeConfig;
    snapshot: SessionSnapshot;
    cells: readonly CharacterState[];
    freeZen: boolean;
    attribution: TextAttribution | null;
    adapter: BrowserInputAdapter;
    isFocused: boolean;
    pasteNotice: boolean;
    liveAnnouncement: string;
    onRestart: () => void;
    onTogglePause: () => void;
    onFinishZen: () => void;
    onEditCustom: () => void;
    onFocusStage: () => void;
  }

  let {
    config,
    snapshot,
    cells,
    freeZen,
    attribution,
    adapter,
    isFocused,
    pasteNotice,
    liveAnnouncement,
    onRestart,
    onTogglePause,
    onFinishZen,
    onEditCustom,
    onFocusStage,
  }: Props = $props();

  let inputEl: HTMLTextAreaElement | null = $state(null);
  let wordsEl: HTMLDivElement | null = $state(null);
  let viewportEl: HTMLDivElement | null = $state(null);

  let caretX = $state(0);
  let caretY = $state(0);
  let scrollY = $state(0);
  let caretHeight = $state(32);
  let typingPulse = $state(false);
  let rafId = 0;
  let pulseTimer: ReturnType<typeof setTimeout> | null = null;
  let detachAdapter: (() => void) | null = null;

  const isIdle = $derived(snapshot.status === 'idle');
  const isActive = $derived(snapshot.status === 'active');
  const isPaused = $derived(snapshot.status === 'paused');
  const showPauseBtn = $derived(isPauseAllowed(config.format) && (isActive || isPaused));

  const hasExplicitNewlines = $derived(!freeZen && cells.some((c) => c.expected === '\n'));
  // Only justify cohesive prose passages on wide desktops so random word lists never form wide gaps.
  const allowJustify = $derived(
    !freeZen &&
      !hasExplicitNewlines &&
      (config.category === 'sentences' ||
        config.category === 'paragraphs' ||
        config.category === 'quotes' ||
        config.format === 'exam')
  );
  const spaceChar = $derived(allowJustify ? ' ' : '\u00a0');

  const targetWordsDone = $derived.by(() => {
    let completed = 0;
    for (let i = 0; i < Math.min(snapshot.caret.index, cells.length); i += 1) {
      if (cells[i]?.expected === ' ') completed += 1;
    }
    return completed;
  });

  const targetWordsTotal = $derived.by(() => {
    let total = cells.length > 0 ? 1 : 0;
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i]?.expected === ' ') total += 1;
    }
    return total;
  });

  const timerDisplay = $derived.by(() => {
    if (snapshot.remainingMs !== null) {
      return `${Math.ceil(snapshot.remainingMs / 1000)}s`;
    }
    return `${Math.floor(snapshot.metrics.activeElapsedMs / 1000)}s`;
  });

  const wordGroups = $derived.by((): WordGroup[] => {
    if (freeZen) return [];
    const groups: WordGroup[] = [];
    let currentChars: CharacterState[] = [];
    let startKey = 0;

    for (let i = 0; i < cells.length; i += 1) {
      const cell = cells[i] as CharacterState;
      if (cell.expected === ' ' || cell.expected === '\n') {
        groups.push({ key: startKey, chars: currentChars, separator: cell });
        currentChars = [];
        startKey = i + 1;
      } else {
        if (currentChars.length === 0) startKey = i;
        currentChars.push(cell);
      }
    }

    if (currentChars.length > 0) {
      groups.push({ key: startKey, chars: currentChars, separator: null });
    }
    return groups;
  });

  const activeWordKey = $derived.by((): number => {
    if (freeZen || wordGroups.length === 0) return -1;
    const caretIdx = snapshot.caret.index;
    for (let i = 0; i < wordGroups.length; i += 1) {
      const group = wordGroups[i] as WordGroup;
      const firstIdx = group.chars[0]?.index ?? group.separator?.index ?? group.key;
      const lastIdx =
        group.separator?.index ?? group.chars[group.chars.length - 1]?.index ?? firstIdx;
      if (caretIdx >= firstIdx && caretIdx <= lastIdx) {
        return group.key;
      }
    }
    return wordGroups[wordGroups.length - 1]?.key ?? -1;
  });

  const freeZenText = $derived.by(() => {
    if (!freeZen) return '';
    return cells.map((c) => c.typed ?? '').join('');
  });

  function updateCaretPosition(): void {
    if (!wordsEl) return;
    const style = getComputedStyle(wordsEl);
    const lineHeight = Number.parseFloat(style.lineHeight) || 40;
    caretHeight = Math.round(lineHeight * 0.72);
    const containerRect = wordsEl.getBoundingClientRect();

    if (freeZen) {
      const marker = wordsEl.querySelector<HTMLElement>('[data-zen-caret="true"]');
      if (marker) {
        const rect = marker.getBoundingClientRect();
        caretX = Math.max(0, rect.left - containerRect.left);
        caretY = rect.top - containerRect.top + Math.round((rect.height - caretHeight) / 2);
      } else {
        caretX = 0;
        caretY = Math.round((lineHeight - caretHeight) / 2);
      }
    } else {
      const caretIdx = snapshot.caret.index;
      const targetEl = wordsEl.querySelector<HTMLElement>(`[data-idx="${caretIdx}"]`);
      if (targetEl) {
        // Place caret after any extras attached at a boundary slot so it tracks at the insertion point
        const extrasEl = wordsEl.querySelector<HTMLElement>(`[data-extras-for="${caretIdx}"]`);
        const anchorEl = extrasEl ?? targetEl;
        const rect = anchorEl.getBoundingClientRect();
        const left = extrasEl ? rect.right - containerRect.left : rect.left - containerRect.left;
        caretX = Math.max(0, left);
        caretY = rect.top - containerRect.top + Math.round((rect.height - caretHeight) / 2);
      } else if (cells.length > 0) {
        const lastEl = wordsEl.querySelector<HTMLElement>(`[data-idx="${cells.length - 1}"]`);
        if (lastEl) {
          const rect = lastEl.getBoundingClientRect();
          caretX = Math.max(0, rect.right - containerRect.left);
          caretY = rect.top - containerRect.top + Math.round((rect.height - caretHeight) / 2);
        }
      } else {
        caretX = 0;
        caretY = Math.round((lineHeight - caretHeight) / 2);
      }
    }

    const rowOffset = caretY - lineHeight * 1.35;
    scrollY = rowOffset > 0 ? Math.round(Math.floor(rowOffset / lineHeight + 0.5) * lineHeight) : 0;
  }

  function scheduleCaretUpdate(): void {
    if (typeof window === 'undefined') return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      updateCaretPosition();
    });
  }

  export function focusInput(): void {
    inputEl?.focus({ preventScroll: true });
    onFocusStage();
  }

  onMount(() => {
    if (inputEl) {
      detachAdapter = adapter.attach(inputEl);
      // Auto-focus on desktop when focus is idle, avoiding header hijacking and mobile virtual keyboards.
      const isCoarsePointer =
        typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      const active = document.activeElement;
      if (
        !isCoarsePointer &&
        (!active || active === document.body || active.id === 'main-content')
      ) {
        inputEl.focus({ preventScroll: true });
      }
    }
    scheduleCaretUpdate();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleCaretUpdate())
        : null;
    if (resizeObserver && viewportEl) {
      resizeObserver.observe(viewportEl);
    }

    return () => {
      resizeObserver?.disconnect();
      detachAdapter?.();
    };
  });

  onDestroy(() => {
    if (rafId) cancelAnimationFrame(rafId);
    if (pulseTimer) clearTimeout(pulseTimer);
  });

  $effect(() => {
    // Re-position caret smoothly whenever caret index, cell extras, or session resets
    void snapshot.sessionId;
    void snapshot.caret.index;
    void snapshot.metrics.counters.extraChars;
    void freeZenText;
    scheduleCaretUpdate();

    if (snapshot.status === 'active') {
      typingPulse = true;
      if (pulseTimer) clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => {
        typingPulse = false;
      }, 450);
    } else {
      typingPulse = false;
    }
  });

  function handleSurfaceClick(): void {
    focusInput();
  }
</script>

<div class="stage-wrapper">
  <div class="live-stats" aria-label="Live session metrics">
    <div class="stats-left">
      <span class="metric timer tabular-nums">{timerDisplay}</span>
      {#if !freeZen && (config.format === 'words' || config.format === 'completion')}
        <span class="metric muted tabular-nums">{targetWordsDone}/{targetWordsTotal}</span>
      {/if}
      {#if !isIdle}
        <span class="metric tabular-nums">
          <strong>{roundForDisplay(snapshot.metrics.wpm, 0)}</strong>
          <span class="unit">wpm</span>
        </span>
        <span class="metric tabular-nums">
          <strong>{roundForDisplay(snapshot.metrics.accuracy, 0)}%</strong>
          <span class="unit">acc</span>
        </span>
      {/if}
    </div>

    {#if isPaused}
      <span class="status-cue" role="status">
        {snapshot.pauseReason === 'inactivity' ? 'Paused · Start typing to resume' : 'Paused'}
      </span>
    {:else if !isFocused}
      <button type="button" class="status-cue action" onclick={focusInput}>
        Click text to focus
      </button>
    {/if}
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class={['stage-surface', !isFocused && 'unfocused', isPaused && 'paused']}
    onclick={handleSurfaceClick}
  >
    <textarea
      bind:this={inputEl}
      class="typing-input"
      aria-label="Typing input area"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      inputmode="text"
      rows="1"></textarea>

    <div bind:this={viewportEl} class={['words-viewport', freeZen && 'zen']}>
      <div
        bind:this={wordsEl}
        class={['words-flow', allowJustify && 'justified']}
        style="transform: translate3d(0, -{scrollY}px, 0);"
        aria-hidden="true"
      >
        <span
          class={['caret', !typingPulse && isFocused && !isPaused && 'blink']}
          style="height: {caretHeight}px; transform: translate3d({caretX}px, {caretY}px, 0);"
        ></span>

        {#if freeZen}
          {#if freeZenText.length === 0}
            <span class="zen-placeholder">Start typing anything...</span>
          {:else}
            <span class="zen-text">{freeZenText}</span>
          {/if}
          <span class="zen-caret-anchor" data-zen-caret="true"></span>
        {:else}
          {#each wordGroups as group (group.key)}
            <span class="word">
              <span
                class={[
                  'word-chars',
                  group.key === activeWordKey && isFocused && !isPaused && 'is-active',
                ]}
              >
                {#each group.chars as cell (cell.index)}<span
                    data-idx={cell.index}
                    class={[
                      'ch',
                      cell.status,
                      group.key === activeWordKey &&
                        isFocused &&
                        !isPaused &&
                        cell.status === 'untyped' &&
                        'in-active-word',
                      group.key === activeWordKey &&
                        isFocused &&
                        !isPaused &&
                        cell.index === snapshot.caret.index &&
                        'is-current',
                      cell.wasCorrected && cell.status === 'correct' && 'corrected',
                    ]}
                  >
                    {cell.expected}
                  </span>{/each}{#if group.separator && group.separator.extras.length > 0}<span
                    data-extras-for={group.separator.index}
                    class="extras"
                  >
                    {group.separator.extras.join('')}
                  </span>{/if}
              </span>{#if group.separator}{#if group.separator.expected === '\n'}<span
                    data-idx={group.separator.index}
                    class={[
                      'ch',
                      'newline',
                      group.separator.status,
                      group.separator.wasCorrected &&
                        group.separator.status === 'correct' &&
                        'corrected',
                    ]}
                  >
                    ↵
                  </span><br />{:else}<span
                    data-idx={group.separator.index}
                    data-space="true"
                    class={[
                      'ch',
                      'space',
                      group.separator.status,
                      group.separator.wasCorrected &&
                        group.separator.status === 'correct' &&
                        'corrected',
                    ]}
                  >
                    {spaceChar}
                  </span>{/if}{/if}
            </span>{/each}
        {/if}
      </div>
    </div>
  </div>

  <div class="stage-meta">
    {#if pasteNotice}
      <p class="notice" role="status">
        Paste is disabled during standard practice. Use Custom text to paste passages.
      </p>
    {:else if attribution && attribution.license === 'public-domain'}
      <p class="attribution">
        {attribution.author}{attribution.source ? `, ${attribution.source}` : ''}
      </p>
    {/if}
  </div>

  <div class="stage-actions">
    <button
      type="button"
      class="stage-btn restart-btn"
      aria-label="Restart session (Esc)"
      title="Restart session (Esc)"
      onclick={() => {
        onRestart();
        focusInput();
      }}
    >
      <DuotoneIcon name="restart" size={18} />
      <span>Restart</span>
      <kbd class="btn-kbd" aria-hidden="true">Esc</kbd>
    </button>

    {#if showPauseBtn}
      <button
        type="button"
        class="stage-btn"
        onclick={() => {
          onTogglePause();
          if (isPaused) focusInput();
        }}
      >
        {#if isPaused}
          <DuotoneIcon name="play" size={17} />
          <span>Resume</span>
        {:else}
          <DuotoneIcon name="pause" size={17} />
          <span>Pause</span>
        {/if}
      </button>
    {/if}

    {#if freeZen}
      <button type="button" class="stage-btn primary" onclick={onFinishZen}>
        <DuotoneIcon name="check" size={17} />
        <span>Finish</span>
      </button>
    {/if}

    {#if config.category === 'custom' && config.format !== 'zen'}
      <button type="button" class="stage-btn" onclick={onEditCustom}>
        <DuotoneIcon name="edit" size={16} />
        <span>Edit text</span>
      </button>
    {/if}
  </div>

  <div class="sr-only" aria-live="polite" aria-atomic="true">{liveAnnouncement}</div>
</div>

<style>
  .stage-wrapper {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
  }

  .live-stats {
    width: 100%;
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    font-family: var(--font-mono);
  }

  .stats-left {
    display: flex;
    align-items: baseline;
    gap: 1.5rem;
    font-size: clamp(1.375rem, 2vw, 1.75rem);
    font-weight: 650;
  }

  .status-cue {
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--text-muted);
    padding: 0.25rem 0.75rem;
    border-radius: var(--radius-sm);
    background-color: var(--surface);
    border: 1px solid var(--border);
    box-shadow: var(--control-shadow);
  }

  .status-cue.action:hover {
    color: var(--accent);
    border-color: var(--accent-edge);
  }

  .metric.timer {
    color: var(--accent);
  }

  .metric.muted {
    color: var(--text-subtle);
    font-size: clamp(1.125rem, 1.6vw, 1.375rem);
  }

  .metric strong {
    color: var(--text);
    font-weight: 650;
  }

  .metric .unit {
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--text-subtle);
    margin-left: 0.25rem;
  }

  .stage-surface {
    position: relative;
    width: 100%;
    padding: var(--space-2) 0;
    cursor: text;
  }

  .typing-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    border: 0;
    padding: 0;
    margin: 0;
    resize: none;
    overflow: hidden;
    font-size: 16px; /* Prevents automatic zoom on mobile Safari focus */
    pointer-events: none;
  }

  .words-viewport {
    position: relative;
    width: 100%;
    height: calc(var(--text-typing) * 1.7 * 3.12);
    overflow: hidden;
    transition: opacity var(--duration-base) var(--ease-standard);
  }

  .words-viewport.zen {
    min-height: calc(var(--text-typing) * 1.7 * 3.12);
    height: auto;
    max-height: calc(var(--text-typing) * 1.7 * 6);
  }

  .stage-surface.unfocused .words-viewport {
    opacity: 0.84;
  }

  .stage-surface.paused .words-viewport {
    opacity: 0.52;
  }

  .words-flow {
    position: relative;
    font-family: var(--font-mono);
    font-size: var(--text-typing);
    line-height: 1.7;
    letter-spacing: 0.008em;
    color: var(--char-untyped);
    user-select: none;
    will-change: transform;
    text-align: left;
    transition: transform 150ms var(--ease-out);
  }

  /* Justify cohesive prose passages on wide desktops only; random words stay naturally left-aligned. */
  @media (min-width: 1024px) {
    .words-flow.justified {
      text-align: justify;
      text-align-last: left;
      text-justify: inter-word;
    }
  }

  .word {
    display: inline-flex;
    align-items: baseline;
    white-space: nowrap;
    vertical-align: top;
  }

  /* Soft brand-tinted active-word highlight using box-shadow so word dimensions never shift */
  .word-chars {
    display: inline-flex;
    align-items: baseline;
    border-radius: 5px;
    transition: background-color var(--duration-instant) var(--ease-standard);
  }

  .word-chars.is-active {
    background-color: var(--active-word-bg);
    box-shadow: 0 0 0 2px var(--active-word-bg);
  }

  .ch {
    transition: color var(--duration-instant) var(--ease-standard);
  }

  .ch.in-active-word {
    color: var(--char-active-word);
  }

  .ch.is-current {
    color: var(--char-current);
  }

  .ch.correct {
    color: var(--char-correct);
  }

  .ch.correct.corrected {
    box-shadow: inset 0 -1.5px 0 var(--char-corrected);
  }

  .ch.incorrect {
    color: var(--char-incorrect);
    background-color: var(--char-incorrect-bg);
    box-shadow: inset 0 -2px 0 var(--char-incorrect);
    border-radius: 2px;
  }

  .words-flow.justified .word {
    display: inline;
    white-space: normal;
  }

  .ch.space {
    display: inline-block;
    width: 1ch;
  }

  .words-flow.justified .ch.space {
    display: inline;
    width: auto;
    white-space: normal;
  }

  .ch.space.incorrect {
    background-color: var(--char-incorrect-bg);
    box-shadow: inset 0 -2px 0 var(--char-incorrect);
  }

  .ch.newline {
    display: inline-block;
    font-size: 0.72em;
    opacity: 0.45;
    padding: 0 0.15em;
    vertical-align: middle;
  }

  .ch.newline.incorrect {
    opacity: 1;
  }

  .extras {
    color: var(--char-incorrect);
    background-color: var(--char-incorrect-bg);
    box-shadow: inset 0 -2px 0 var(--char-incorrect);
    border-radius: 2px;
    font-size: 0.92em;
  }

  .zen-text {
    color: var(--char-correct);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .zen-placeholder {
    color: var(--char-untyped);
    opacity: 0.7;
  }

  .zen-caret-anchor {
    display: inline-block;
    width: 0;
    height: 1em;
    vertical-align: baseline;
  }

  .caret {
    position: absolute;
    top: 0;
    left: 0;
    width: 3px;
    border-radius: 3px;
    background-color: var(--caret-color);
    pointer-events: none;
    will-change: transform;
    transition: transform 65ms var(--ease-standard);
  }

  .caret.blink {
    animation: caret-blink 1.05s ease-in-out infinite;
  }

  @keyframes caret-blink {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0;
    }
  }

  .stage-meta {
    min-height: 1.5rem;
    text-align: center;
  }

  .notice {
    font-size: var(--text-sm);
    color: var(--warning);
  }

  .attribution {
    font-size: var(--text-sm);
    color: var(--text-subtle);
  }

  .stage-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    margin-top: var(--space-3);
  }

  .stage-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0 1.375rem;
    border-radius: var(--radius-sm);
    font-size: var(--text-base);
    font-weight: 550;
    color: var(--text);
    background-color: var(--surface-tonal);
    border: 1px solid transparent;
    box-shadow: var(--tonal-shadow);
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .stage-btn:hover {
    background-color: var(--surface);
    color: var(--text);
    box-shadow: var(--control-shadow);
  }

  .stage-btn:active {
    transform: scale(0.985);
    box-shadow: var(--well-shadow);
  }

  .stage-btn.primary {
    background-color: var(--button);
    border-color: transparent;
    color: var(--button-text);
    box-shadow: var(--action-shadow);
  }

  .stage-btn.primary:hover {
    background-color: var(--accent-hover);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
  }

  .btn-kbd {
    display: inline-flex;
    align-items: center;
    padding: 0.125rem 0.4375rem;
    border-radius: var(--radius-xs);
    background-color: var(--surface-2);
    color: var(--text-subtle);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.2;
    margin-left: 0.125rem;
  }

  @media (max-width: 719.98px) {
    .words-viewport {
      height: calc(var(--text-typing) * 1.7 * 4.15);
    }

    .stage-btn {
      min-height: var(--touch-target);
    }

    .btn-kbd {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .words-flow,
    .word-chars,
    .caret,
    .ch {
      transition: none;
    }

    .caret.blink {
      animation: none;
      opacity: 1;
    }
  }
</style>
