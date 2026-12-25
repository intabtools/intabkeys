<script lang="ts">
  import { getWeakCharacters, roundForDisplay, type SessionSnapshot } from '../../core/index.ts';
  import DuotoneIcon from '../../shared/components/DuotoneIcon.svelte';

  interface Props {
    snapshot: SessionSnapshot;
    languageLabel: string;
    difficultyLabel: string;
    exerciseTitle: string;
    onRestart: () => void;
    onNext: () => void;
  }

  let { snapshot, languageLabel, difficultyLabel, exerciseTitle, onRestart, onNext }: Props =
    $props();

  const metrics = $derived(snapshot.metrics);
  const counters = $derived(metrics.counters);
  const weakChars = $derived(getWeakCharacters(snapshot.charStats, 1).slice(0, 8));
  const elapsedSeconds = $derived(roundForDisplay(metrics.activeElapsedMs / 1000, 1));

  function formatDisplayChar(char: string): string {
    if (char === ' ') return 'Space';
    if (char === '\t') return 'Tab';
    if (char === '\n') return 'Enter';
    return char;
  }
</script>

<section class="results" aria-label="Code session results">
  <div class="result-context">
    <span class="context-lang">{languageLabel}</span>
    <span class="context-sep" aria-hidden="true">·</span>
    <span class="context-diff">{difficultyLabel}</span>
    <span class="context-sep" aria-hidden="true">·</span>
    <span class="context-title">{exerciseTitle}</span>
  </div>

  <div class="primary-stats">
    <div class="stat-hero">
      <span class="stat-label">wpm</span>
      <span class="stat-value accent tabular-nums">{roundForDisplay(metrics.wpm, 0)}</span>
    </div>
    <div class="stat-hero">
      <span class="stat-label">acc</span>
      <span class="stat-value tabular-nums">{roundForDisplay(metrics.accuracy, 1)}%</span>
    </div>
    <div class="stat-hero">
      <span class="stat-label">raw</span>
      <span class="stat-value muted tabular-nums">{roundForDisplay(metrics.rawWpm, 0)}</span>
    </div>
    <div class="stat-hero">
      <span class="stat-label">time</span>
      <span class="stat-value muted tabular-nums">{elapsedSeconds}s</span>
    </div>
  </div>

  <div class="secondary-stats">
    <div class="stat-item">
      <span class="item-label">cpm</span>
      <span class="item-value tabular-nums">{roundForDisplay(metrics.cpm, 0)}</span>
    </div>
    <div class="stat-item">
      <span class="item-label">characters</span>
      <span class="item-value tabular-nums" title="correct / incorrect / extra / corrected">
        {counters.correctChars}/{counters.incorrectChars}/{counters.extraChars}/{counters.correctedErrors}
      </span>
    </div>
    <div class="stat-item">
      <span class="item-label">consistency</span>
      <span class="item-value tabular-nums">
        {metrics.consistency !== null ? `${roundForDisplay(metrics.consistency, 1)}%` : 'N/A'}
      </span>
    </div>
    {#if metrics.symbolAccuracy !== null}
      <div class="stat-item">
        <span class="item-label">symbols</span>
        <span class="item-value tabular-nums">{roundForDisplay(metrics.symbolAccuracy, 1)}%</span>
      </div>
    {/if}
    {#if counters.assistedChars > 0}
      <div class="stat-item">
        <span class="item-label">assisted</span>
        <span class="item-value tabular-nums" title="Expanded spaces from Tab indentation">
          {counters.assistedChars}
        </span>
      </div>
    {/if}
  </div>

  {#if snapshot.completionReason === 'cancelled'}
    <p class="result-note">Session cancelled before completion.</p>
  {:else}
    {#if metrics.isTooShort}
      <p class="result-note">Session was too short for a representative score.</p>
    {/if}
    {#if snapshot.wasAutoPaused && snapshot.wasManuallyPaused}
      <p class="result-note">
        Session was paused manually and for inactivity; results reflect active typing time only.
      </p>
    {:else if snapshot.wasAutoPaused}
      <p class="result-note">
        Session paused automatically due to inactivity; results reflect active typing time only.
      </p>
    {:else if snapshot.wasPaused}
      <p class="result-note">Session was paused; results reflect active typing time only.</p>
    {/if}
  {/if}

  {#if weakChars.length > 0}
    <div class="weak-section">
      <span class="weak-heading">Missed characters (this session)</span>
      <div class="weak-list">
        {#each weakChars as entry (entry.char)}
          <span class="weak-chip tabular-nums">
            <kbd>{formatDisplayChar(entry.char)}</kbd>
            <span class="weak-rate">{entry.errors}/{entry.attempts}</span>
          </span>
        {/each}
      </div>
    </div>
  {/if}

  <div class="actions">
    <button type="button" class="action-btn primary" onclick={onNext}>
      <DuotoneIcon name="next" size={18} />
      <span>Next exercise</span>
    </button>
    <button type="button" class="action-btn" onclick={onRestart}>
      <DuotoneIcon name="restart" size={17} />
      <span>Restart</span>
    </button>
  </div>

  <p class="history-note">
    Results are shown for this session only. Local history and personal bests are scheduled for
    Phase 5.
  </p>
</section>

<style>
  .results {
    width: 100%;
    max-width: 56rem;
    margin: 0 auto;
    padding: var(--space-8);
    border-radius: var(--radius-xl);
    background-color: var(--surface);
    background-image: var(--material-skin);
    border: 1px solid var(--border);
    box-shadow: var(--shelf-shadow);
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    animation: results-enter var(--duration-base) var(--ease-out);
  }

  .result-context {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .context-lang {
    color: var(--accent-code);
    font-weight: 600;
  }

  .context-title {
    color: var(--text);
    font-weight: 550;
  }

  .context-sep {
    color: var(--text-subtle);
  }

  .primary-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .stat-hero {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .stat-label {
    font-size: var(--text-base);
    font-weight: 500;
    color: var(--text-subtle);
  }

  .stat-value {
    font-family: var(--font-mono);
    font-size: clamp(2.5rem, 5vw, 4rem);
    font-weight: 650;
    line-height: 1.05;
    letter-spacing: -0.02em;
    color: var(--text);
  }

  .stat-value.accent {
    color: var(--accent);
  }

  .stat-value.muted {
    color: var(--text-muted);
  }

  .secondary-stats {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-5) var(--space-10);
    padding: var(--space-5) 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .item-label {
    font-size: var(--text-sm);
    color: var(--text-subtle);
  }

  .item-value {
    font-family: var(--font-mono);
    font-size: var(--text-xl);
    font-weight: 600;
    color: var(--text);
  }

  .result-note,
  .history-note {
    font-size: var(--text-sm);
    color: var(--text-subtle);
  }

  .weak-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .weak-heading {
    font-size: var(--text-sm);
    color: var(--text-subtle);
  }

  .weak-list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .weak-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.75rem;
    border-radius: var(--radius-sm);
    background-color: var(--surface-tonal);
    box-shadow: var(--tonal-shadow);
    font-size: var(--text-sm);
  }

  .weak-chip kbd {
    font-weight: 650;
    color: var(--danger);
  }

  .weak-rate {
    color: var(--text-subtle);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: 0 1.375rem;
    border-radius: var(--radius-sm);
    font-size: var(--text-base);
    font-weight: 600;
    color: var(--text);
    background-color: var(--surface-tonal);
    border: 1px solid transparent;
    box-shadow: var(--tonal-shadow);
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .action-btn:hover {
    background-color: var(--surface-hover);
    box-shadow: var(--control-shadow);
  }

  .action-btn.primary {
    background-color: var(--button);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
  }

  .action-btn.primary:hover {
    background-color: var(--accent-hover);
  }

  .action-btn:active {
    transform: scale(0.985);
  }

  @keyframes results-enter {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 600px) {
    .primary-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .results {
      animation: none;
    }
  }
</style>
