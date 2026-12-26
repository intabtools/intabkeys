<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import {
    isPauseAllowed,
    roundForDisplay,
    type CharacterState,
    type CodePracticeConfig,
    type SessionSnapshot,
  } from '../../core/index.ts';
  import type { BrowserInputAdapter } from '../../platform/keyboard/inputAdapter.ts';
  import DuotoneIcon from '../../shared/components/DuotoneIcon.svelte';
  import type { SyntaxTokenKind } from './highlighter.ts';

  interface CodeLine {
    readonly lineNumber: number;
    readonly startIdx: number;
    readonly chars: readonly CharacterState[];
    readonly newline: CharacterState | null;
  }

  interface Props {
    config: CodePracticeConfig;
    snapshot: SessionSnapshot;
    cells: readonly CharacterState[];
    syntaxTokens: readonly (SyntaxTokenKind | null)[] | null;
    freeZen: boolean;
    languageLabel: string;
    difficultyLabel: string;
    exerciseTitle: string;
    indentLabel: string;
    isMixed: boolean;
    adapter: BrowserInputAdapter;
    isFocused: boolean;
    pasteNotice: boolean;
    liveAnnouncement: string;
    onRestart: () => void;
    onNextExercise: () => void;
    onTogglePause: () => void;
    onFinishZen: () => void;
    onFocusStage: () => void;
  }

  let {
    config,
    snapshot,
    cells,
    syntaxTokens,
    freeZen,
    languageLabel,
    difficultyLabel,
    exerciseTitle,
    indentLabel,
    isMixed,
    adapter,
    isFocused,
    pasteNotice,
    liveAnnouncement,
    onRestart,
    onNextExercise,
    onTogglePause,
    onFinishZen,
    onFocusStage,
  }: Props = $props();

  let inputEl: HTMLTextAreaElement | null = $state(null);
  let codeLinesEl: HTMLDivElement | null = $state(null);
  let scrollEl: HTMLDivElement | null = $state(null);

  let caretX = $state(0);
  let caretY = $state(0);
  let caretHeight = $state(22);
  let typingPulse = $state(false);
  let rafId = 0;
  let pulseTimer: ReturnType<typeof setTimeout> | null = null;
  let detachAdapter: (() => void) | null = null;

  const isIdle = $derived(snapshot.status === 'idle');
  const isActive = $derived(snapshot.status === 'active');
  const isPaused = $derived(snapshot.status === 'paused');
  const showPauseBtn = $derived(isPauseAllowed(config.format) && (isActive || isPaused));

  const timerDisplay = $derived.by(() => {
    if (snapshot.remainingMs !== null) {
      return `${Math.ceil(snapshot.remainingMs / 1000)}s`;
    }
    return `${Math.floor(snapshot.metrics.activeElapsedMs / 1000)}s`;
  });

  // Align UTF-16 syntax tokens from highlight.js to grapheme cell indices once per highlight change.
  const tokenByCellIndex = $derived.by((): (SyntaxTokenKind | null)[] | null => {
    if (!syntaxTokens || freeZen || cells.length === 0) return null;
    const mapped: (SyntaxTokenKind | null)[] = new Array(cells.length);
    let utf16Offset = 0;
    for (let i = 0; i < cells.length; i += 1) {
      const ch = cells[i]?.expected ?? '';
      mapped[i] = syntaxTokens[utf16Offset] ?? null;
      utf16Offset += ch.length;
    }
    return mapped;
  });

  const codeLines = $derived.by((): CodeLine[] => {
    if (freeZen) return [];
    const lines: CodeLine[] = [];
    let currentChars: CharacterState[] = [];
    let startIdx = 0;

    for (let i = 0; i < cells.length; i += 1) {
      const cell = cells[i] as CharacterState;
      if (cell.expected === '\n') {
        lines.push({
          lineNumber: lines.length + 1,
          startIdx,
          chars: currentChars,
          newline: cell,
        });
        currentChars = [];
        startIdx = i + 1;
      } else {
        if (currentChars.length === 0) startIdx = i;
        currentChars.push(cell);
      }
    }

    if (currentChars.length > 0 || lines.length === 0) {
      lines.push({
        lineNumber: lines.length + 1,
        startIdx,
        chars: currentChars,
        newline: null,
      });
    }
    return lines;
  });

  const activeLineNumber = $derived(snapshot.caret.line + 1);
  const freeZenText = $derived.by(() => {
    if (!freeZen) return '';
    return cells.map((c) => c.typed ?? '').join('');
  });

  function updateCaretPosition(): void {
    if (!codeLinesEl) return;
    const style = getComputedStyle(codeLinesEl);
    const lineHeight = Number.parseFloat(style.lineHeight) || 30;
    caretHeight = Math.round(lineHeight * 0.72);
    const containerRect = codeLinesEl.getBoundingClientRect();

    if (freeZen) {
      const marker = codeLinesEl.querySelector<HTMLElement>('[data-zen-caret="true"]');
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
      const targetEl = codeLinesEl.querySelector<HTMLElement>(`[data-idx="${caretIdx}"]`);
      if (targetEl) {
        const extrasEl = codeLinesEl.querySelector<HTMLElement>(`[data-extras-for="${caretIdx}"]`);
        const anchorEl = extrasEl ?? targetEl;
        const rect = anchorEl.getBoundingClientRect();
        const left = extrasEl ? rect.right - containerRect.left : rect.left - containerRect.left;
        caretX = Math.max(0, left);
        caretY = rect.top - containerRect.top + Math.round((rect.height - caretHeight) / 2);
      } else if (cells.length > 0) {
        const lastEl = codeLinesEl.querySelector<HTMLElement>(`[data-idx="${cells.length - 1}"]`);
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

    // Keep caret comfortably visible inside vertical/horizontal scroll bounds.
    if (scrollEl) {
      const viewTop = scrollEl.scrollTop;
      const viewBottom = viewTop + scrollEl.clientHeight;
      const padY = lineHeight * 1.2;
      if (caretY < viewTop + padY) {
        scrollEl.scrollTop = Math.max(0, caretY - padY);
      } else if (caretY + caretHeight > viewBottom - padY) {
        scrollEl.scrollTop = caretY + caretHeight - scrollEl.clientHeight + padY;
      }

      const viewLeft = scrollEl.scrollLeft;
      const viewRight = viewLeft + scrollEl.clientWidth - 72;
      if (caretX < viewLeft) {
        scrollEl.scrollLeft = Math.max(0, caretX - 24);
      } else if (caretX > viewRight) {
        scrollEl.scrollLeft = caretX - scrollEl.clientWidth + 112;
      }
    }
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
    if (resizeObserver && scrollEl) {
      resizeObserver.observe(scrollEl);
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
</script>

<div class="code-stage">
  <div class="stage-stats" aria-label="Live statistics">
    <div class="stats-left">
      <span class="metric timer tabular-nums">{timerDisplay}</span>
      {#if !isIdle}
        <span class="metric tabular-nums">
          <strong>{roundForDisplay(snapshot.metrics.wpm, 0)}</strong>
          <span class="unit">wpm</span>
        </span>
        <span class="metric tabular-nums">
          <strong>{roundForDisplay(snapshot.metrics.accuracy, 0)}%</strong>
          <span class="unit">acc</span>
        </span>
        {#if !freeZen}
          <span class="metric muted tabular-nums">
            {activeLineNumber}/{codeLines.length}
            <span class="unit">lines</span>
          </span>
        {/if}
      {/if}
    </div>

    <div class="stats-right">
      {#if isPaused}
        <span class="status-cue" role="status">
          {snapshot.pauseReason === 'inactivity' ? 'Paused · Start typing to resume' : 'Paused'}
        </span>
      {:else if !isFocused}
        <button type="button" class="status-cue action" onclick={focusInput}>
          Click code to focus
        </button>
      {/if}
    </div>
  </div>

  <div
    class={['code-panel', !isFocused && 'unfocused', isPaused && 'paused']}
    role="presentation"
    onclick={focusInput}
  >
    <div class="code-header">
      <div class="code-meta-left">
        <span class={['lang-badge', isMixed && 'is-mixed']}>{languageLabel}</span>
        <span class="exercise-title">{exerciseTitle}</span>
      </div>
      <div class="code-meta-right">
        <span class="meta-item">{difficultyLabel}</span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <span class="meta-item">{indentLabel}</span>
        <span class="meta-sep hint-sep" aria-hidden="true">·</span>
        <span class="meta-item key-hint">Tab indents · Shift+Tab exits</span>
      </div>
    </div>

    <textarea
      bind:this={inputEl}
      class="typing-input"
      aria-label="Code typing input area"
      autocomplete="off"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
      inputmode="text"></textarea>

    <div bind:this={scrollEl} class={['code-scroll', freeZen && 'zen']}>
      <div class="code-grid">
        <div bind:this={codeLinesEl} class="code-lines">
          {#if freeZen}
            <div class="code-row is-active-line">
              <span class="gutter tabular-nums" aria-hidden="true">1</span>
              <span class="line-content zen-line">
                {#if freeZenText.length === 0}
                  <span class="zen-caret-anchor" data-zen-caret="true"></span>
                  <span class="zen-placeholder">Start typing code freely...</span>
                {:else}
                  <span class="zen-text">{freeZenText}</span><span
                    class="zen-caret-anchor"
                    data-zen-caret="true"
                  ></span>
                {/if}
              </span>
            </div>
          {:else}
            {#each codeLines as line (line.lineNumber)}
              <div class={['code-row', line.lineNumber === activeLineNumber && 'is-active-line']}>
                <span class="gutter tabular-nums" aria-hidden="true">{line.lineNumber}</span>
                <span class="line-content">
                  {#each line.chars as cell (cell.index)}
                    <span
                      data-idx={cell.index}
                      class={[
                        'ch',
                        cell.status,
                        cell.wasCorrected && 'corrected',
                        cell.expected === ' ' && 'ws-space',
                        cell.expected === '\t' && 'ws-tab',
                        cell.index === snapshot.caret.index && 'is-current',
                        tokenByCellIndex?.[cell.index] && `syn-${tokenByCellIndex[cell.index]}`,
                      ]}
                    >
                      {cell.expected === ' ' ? ' ' : cell.expected === '\t' ? '\t' : cell.expected}
                    </span>{#if cell.extras.length > 0}<span
                        class="extras"
                        data-extras-for={cell.index}
                      >
                        {cell.extras.join('')}
                      </span>{/if}
                  {/each}
                  {#if line.newline}
                    <span
                      data-idx={line.newline.index}
                      class={[
                        'ch nl',
                        line.newline.status,
                        line.newline.wasCorrected && 'corrected',
                        line.newline.index === snapshot.caret.index && 'is-current',
                      ]}
                      aria-label="newline"
                    >
                      ↵
                    </span>{#if line.newline.extras.length > 0}<span
                        class="extras"
                        data-extras-for={line.newline.index}
                      >
                        {line.newline.extras.join('')}
                      </span>{/if}
                  {/if}
                </span>
              </div>
            {/each}
          {/if}

          <span
            class={['caret', !typingPulse && isFocused && !isPaused && 'blink']}
            aria-hidden="true"
            style="transform: translate3d({caretX}px, {caretY}px, 0); height: {caretHeight}px;"
          ></span>
        </div>
      </div>
    </div>
  </div>

  <div class="stage-meta">
    {#if pasteNotice}
      <p class="notice" role="status">
        Paste is disabled during standard practice. Use Custom code to practice your own snippets.
      </p>
    {/if}
    <span class="sr-only" aria-live="polite" aria-atomic="true">{liveAnnouncement}</span>
  </div>

  <div class="stage-actions">
    <button
      type="button"
      class="stage-btn"
      aria-label="Restart session (Esc)"
      title="Restart current exercise (Esc)"
      onclick={onRestart}
    >
      <DuotoneIcon name="restart" size={17} />
      <span>Restart</span>
      <kbd class="btn-kbd">Esc</kbd>
    </button>

    {#if !freeZen}
      <button
        type="button"
        class="stage-btn"
        title="Load another exercise"
        onclick={onNextExercise}
      >
        <DuotoneIcon name="next" size={17} />
        <span>Next exercise</span>
      </button>
    {/if}

    {#if showPauseBtn}
      <button
        type="button"
        class="stage-btn"
        onclick={() => {
          if (isPaused) focusInput();
          onTogglePause();
        }}
      >
        {#if isPaused}
          <DuotoneIcon name="play" size={16} />
          <span>Resume</span>
        {:else}
          <DuotoneIcon name="pause" size={16} />
          <span>Pause</span>
        {/if}
      </button>
    {/if}

    {#if freeZen && (isActive || isPaused)}
      <button type="button" class="stage-btn primary" onclick={onFinishZen}>
        <DuotoneIcon name="check" size={17} />
        <span>Finish</span>
      </button>
    {/if}
  </div>
</div>

<style>
  .code-stage {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .stage-stats {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3) var(--space-5);
    min-height: 2.25rem;
  }

  .stats-left {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-6);
  }

  .stats-right {
    display: flex;
    align-items: center;
  }

  .metric {
    font-family: var(--font-mono);
    font-size: clamp(1.375rem, 2.2vw, 1.75rem);
    font-weight: 650;
    color: var(--text);
    line-height: 1.1;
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

  .status-cue {
    font-size: var(--text-xs);
    font-weight: 550;
    color: var(--text-muted);
    padding: 0.3125rem 0.6875rem;
    border-radius: var(--radius-sm);
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
  }

  .status-cue.action:hover {
    color: var(--accent);
    background-color: var(--surface);
    box-shadow: var(--control-shadow);
  }

  .code-panel {
    position: relative;
    width: 100%;
    border-radius: var(--radius-lg);
    background-color: var(--code-surface);
    border: 1px solid var(--border);
    box-shadow: var(--shelf-shadow);
    overflow: hidden;
    cursor: text;
    transition: opacity var(--duration-base) var(--ease-standard);
  }

  .code-panel.unfocused .code-scroll {
    opacity: 0.94;
  }

  .code-panel.paused .code-scroll {
    opacity: 0.56;
  }

  .code-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-4);
    padding: 0.625rem var(--space-4);
    background-color: var(--code-gutter);
    border-bottom: 1px solid var(--border-quiet);
    font-size: var(--text-xs);
  }

  .code-meta-left,
  .code-meta-right {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .lang-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.1875rem 0.5625rem;
    border-radius: var(--radius-xs);
    background-color: var(--accent-code-soft);
    color: var(--accent-code);
    font-weight: 650;
  }

  .exercise-title {
    color: var(--text);
    font-weight: 600;
    font-size: var(--text-sm);
  }

  .meta-item {
    color: var(--text-subtle);
    font-weight: 500;
  }

  .meta-sep {
    color: var(--border-strong);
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
    font-size: 16px;
    pointer-events: none;
  }

  .code-scroll {
    width: 100%;
    overflow-x: auto;
    overflow-y: auto;
    max-height: clamp(22rem, 58vh, 38rem);
    min-height: 15rem;
    padding: var(--space-5) 0;
    scrollbar-gutter: stable;
  }

  .code-grid {
    display: inline-block;
    min-width: 100%;
  }

  .code-lines {
    position: relative;
    font-family: var(--font-mono);
    font-size: var(--text-typing-code);
    line-height: 1.72;
    text-align: left;
    user-select: none;
    tab-size: 4;
  }

  .code-row {
    display: flex;
    align-items: baseline;
    white-space: pre;
    padding-right: var(--space-8);
    min-width: 100%;
    border-left: 2.5px solid transparent;
  }

  .code-row.is-active-line {
    background-color: var(--code-active-line);
    border-left-color: var(--caret-color);
  }

  .gutter {
    flex: 0 0 3.5rem;
    padding-right: var(--space-5);
    text-align: right;
    color: var(--code-gutter-text);
    font-size: 0.82em;
    user-select: none;
  }

  .code-row.is-active-line .gutter {
    color: var(--code-gutter-active);
    font-weight: 600;
  }

  .line-content {
    display: inline-block;
    white-space: pre;
  }

  .ch {
    display: inline;
    transition: color var(--duration-instant) var(--ease-standard);
  }

  /* Syntax colors apply clearly to untyped code and snap to full crispness when typed */
  .ch.untyped {
    opacity: 0.82;
  }

  .ch.untyped.is-current {
    opacity: 1;
  }

  .ch.syn-keyword {
    color: var(--syn-keyword);
  }
  .ch.syn-string {
    color: var(--syn-string);
  }
  .ch.syn-comment {
    color: var(--syn-comment);
  }
  .ch.syn-number {
    color: var(--syn-number);
  }
  .ch.syn-type {
    color: var(--syn-type);
  }
  .ch.syn-title {
    color: var(--syn-title);
  }
  .ch.syn-attr {
    color: var(--syn-attr);
  }
  .ch.syn-built_in {
    color: var(--syn-built-in);
  }
  .ch.syn-literal {
    color: var(--syn-literal);
  }
  .ch.syn-meta {
    color: var(--syn-meta);
  }
  .ch.syn-operator {
    color: var(--syn-operator);
  }
  .ch.syn-variable {
    color: var(--syn-variable);
  }
  .ch.syn-selector {
    color: var(--syn-selector);
  }
  .ch.syn-tag {
    color: var(--syn-tag);
  }

  .ch.correct {
    opacity: 1;
  }

  .ch.correct:not([class*='syn-']) {
    color: var(--char-correct);
  }

  .ch.correct.corrected {
    box-shadow: inset 0 -1.5px 0 var(--char-corrected);
  }

  .ch.incorrect {
    opacity: 1;
    color: var(--char-incorrect);
    background-color: var(--char-incorrect-bg);
    box-shadow: inset 0 -2px 0 var(--char-incorrect);
    border-radius: 2px;
  }

  .ch.ws-space {
    position: relative;
  }

  .ch.ws-space.untyped::before {
    content: '·';
    position: absolute;
    left: 0;
    right: 0;
    text-align: center;
    color: var(--code-ws);
    pointer-events: none;
  }

  .ch.ws-tab {
    position: relative;
    display: inline-block;
    width: 4ch;
  }

  .ch.ws-tab.untyped::before {
    content: '→';
    position: absolute;
    left: 0.25ch;
    color: var(--code-ws);
    font-size: 0.85em;
    pointer-events: none;
  }

  .ch.nl {
    display: inline-block;
    padding: 0 0.2ch;
    color: var(--code-ws);
    font-size: 0.78em;
    opacity: 0.65;
  }

  .ch.nl.correct {
    opacity: 0.3;
    color: var(--char-correct);
  }

  .ch.nl.incorrect {
    opacity: 1;
    color: var(--char-incorrect);
  }

  .extras {
    color: var(--char-incorrect);
    background-color: var(--char-incorrect-bg);
    box-shadow: inset 0 -2px 0 var(--char-incorrect);
    border-radius: 2px;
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
    width: 2.5px;
    border-radius: 2px;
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

  .stage-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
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
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .stage-btn:hover {
    background-color: var(--surface);
    box-shadow: var(--control-shadow);
  }

  .stage-btn:active {
    transform: scale(0.985);
    box-shadow: var(--well-shadow);
  }

  .stage-btn.primary {
    background-color: var(--button);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
  }

  .stage-btn.primary:hover {
    background-color: var(--accent-hover);
    color: var(--button-text);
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
    .gutter {
      flex: 0 0 2.5rem;
      padding-right: var(--space-2);
    }

    .key-hint,
    .hint-sep,
    .btn-kbd {
      display: none;
    }

    .stage-btn {
      min-height: var(--touch-target);
    }
  }

  @media (prefers-reduced-motion: reduce) {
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
