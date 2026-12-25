<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    TypingSessionEngine,
    getWeakCharacters,
    type CharacterState,
    type SessionSnapshot,
    type TextPracticeConfig,
  } from '../../core/index.ts';
  import {
    getHumanLanguage,
    type TextAttribution,
    type TextCategory,
  } from '../../content/registry.ts';
  import { browserClock, createBrowserInputAdapter } from '../../platform/keyboard/inputAdapter.ts';
  import CustomTextModal from './CustomTextModal.svelte';
  import TextConfigBar from './TextConfigBar.svelte';
  import TextResults from './TextResults.svelte';
  import TypingStage from './TypingStage.svelte';
  import { DEFAULT_TEXT_CONFIG, normalizeConfigForChange } from './config.ts';

  const DEFAULT_CUSTOM_SAMPLE =
    'Write or paste your own text to practice directly in your browser.\nAll custom passages stay on your device.';

  let config = $state<TextPracticeConfig>({
    ...DEFAULT_TEXT_CONFIG,
    behavior: { ...DEFAULT_TEXT_CONFIG.behavior },
  });
  let customText = $state<string>(DEFAULT_CUSTOM_SAMPLE);
  let sessionWeakChars = $state<string[]>([]);
  let showCustomModal = $state(false);
  let isFocused = $state(false);
  let pasteNotice = $state(false);
  let liveAnnouncement = $state('');
  let seedCounter = 1;
  const initialBundle = createEngineBundle(
    DEFAULT_TEXT_CONFIG,
    DEFAULT_CUSTOM_SAMPLE,
    [],
    seedCounter
  );
  let attribution = $state<TextAttribution | null>(initialBundle.attribution);
  let tickTimer: ReturnType<typeof setInterval> | null = null;
  let pasteTimer: ReturnType<typeof setTimeout> | null = null;
  let lastStatus = 'idle';

  let engine = initialBundle.engine;
  const initialSnapshot = engine.getSnapshot();
  let snapshot = $state<SessionSnapshot>(initialSnapshot);
  let cells = $state<CharacterState[]>([...engine.getCells()]);
  let freeZen = $derived(config.format === 'zen');
  let stageRef: TypingStage | null = $state(null);
  let lastSyncedCaret = initialSnapshot.caret.index;
  let lastSyncedSessionId = initialSnapshot.sessionId;

  const adapter = createBrowserInputAdapter(() => engine, {
    onUpdate: syncFromEngine,
    onRestart: handleRestartSamePrompt,
    onPasteBlocked: showPasteNotice,
    onFocusChange: (focused) => {
      isFocused = focused;
    },
  });

  function createEngineBundle(
    cfg: TextPracticeConfig,
    custom: string,
    weak: readonly string[],
    seed: number
  ): { engine: TypingSessionEngine; attribution: TextAttribution | null } {
    const lang = getHumanLanguage(cfg.language);
    if (!lang) {
      throw new Error(`Unsupported language: ${cfg.language}`);
    }
    const generated = lang.generate({
      language: cfg.language,
      category: cfg.category as TextCategory,
      format: cfg.format,
      difficulty: cfg.difficulty,
      durationSeconds: cfg.durationSeconds,
      wordCount: cfg.wordCount,
      includeNumbers: cfg.includeNumbers,
      includePunctuation: cfg.includePunctuation,
      includeSymbols: cfg.includeSymbols,
      includeCapitalization: cfg.includeCapitalization,
      customText: custom,
      weakChars: weak,
      seed,
    });
    const safeTarget =
      cfg.format === 'zen'
        ? ''
        : generated.text.length > 0
          ? generated.text
          : DEFAULT_CUSTOM_SAMPLE;
    return {
      attribution: generated.attribution,
      engine: new TypingSessionEngine({
        config: cfg,
        targetText: safeTarget,
        clock: browserClock,
      }),
    };
  }

  function stopTicker(): void {
    if (tickTimer !== null) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function ensureTicker(): void {
    if (tickTimer !== null) return;
    tickTimer = setInterval(() => {
      const next = engine.tick();
      snapshot = next;
      if (next.status !== 'active') {
        stopTicker();
        if (next.status === 'completed' && lastStatus !== 'completed') {
          captureWeakChars(next);
          liveAnnouncement = `Session complete. ${Math.round(next.metrics.wpm)} words per minute, ${Math.round(next.metrics.accuracy)} percent accuracy.`;
        }
        lastStatus = next.status;
      }
    }, 200);
  }

  function captureWeakChars(snap: SessionSnapshot): void {
    const weak = getWeakCharacters(snap.charStats, 1)
      .slice(0, 6)
      .map((entry) => entry.char);
    if (weak.length > 0) {
      sessionWeakChars = weak;
    }
  }

  function syncCellsIncrementally(next: SessionSnapshot): void {
    if (
      config.format === 'zen' ||
      next.sessionId !== lastSyncedSessionId ||
      cells.length !== next.targetLength
    ) {
      cells = [...engine.getCells()];
      lastSyncedCaret = next.caret.index;
      lastSyncedSessionId = next.sessionId;
      return;
    }

    // Update only the narrow slice around the previous and current caret instead of cloning all cells.
    const start = Math.max(0, Math.min(lastSyncedCaret, next.caret.index) - 2);
    const end = Math.min(next.targetLength, Math.max(lastSyncedCaret, next.caret.index) + 2);
    if (end > start) {
      const slice = engine.getCells(start, end);
      for (let i = 0; i < slice.length; i += 1) {
        cells[start + i] = slice[i] as CharacterState;
      }
    }
    lastSyncedCaret = next.caret.index;
  }

  function syncFromEngine(): void {
    const next = engine.getSnapshot();
    snapshot = next;
    syncCellsIncrementally(next);

    if (next.status === 'active') {
      ensureTicker();
      if (lastStatus === 'idle') {
        liveAnnouncement = 'Session started.';
      }
    } else {
      stopTicker();
      if (next.status === 'completed' && lastStatus !== 'completed') {
        captureWeakChars(next);
        liveAnnouncement = `Session complete. ${Math.round(next.metrics.wpm)} words per minute, ${Math.round(next.metrics.accuracy)} percent accuracy.`;
      }
    }
    lastStatus = next.status;
  }

  function rebuildSession(
    nextConfig: TextPracticeConfig,
    regenerate: boolean,
    focusStage = true
  ): void {
    stopTicker();
    if (regenerate) {
      seedCounter += 1;
    }
    config = nextConfig;
    const prevTarget =
      !regenerate && config.format !== 'zen' ? cells.map((c) => c.expected).join('') : null;
    if (prevTarget && prevTarget.length > 0) {
      engine = new TypingSessionEngine({
        config: nextConfig,
        targetText: prevTarget,
        clock: browserClock,
      });
    } else {
      const bundle = createEngineBundle(nextConfig, customText, sessionWeakChars, seedCounter);
      engine = bundle.engine;
      attribution = bundle.attribution;
    }
    adapter.setSessionId(engine.currentSessionId);
    lastStatus = 'idle';
    snapshot = engine.getSnapshot();
    cells = [...engine.getCells()];
    lastSyncedCaret = snapshot.caret.index;
    lastSyncedSessionId = snapshot.sessionId;
    liveAnnouncement = 'Session ready.';
    if (focusStage) {
      queueMicrotask(() => stageRef?.focusInput());
    }
  }

  function handleConfigUpdate(patch: Partial<TextPracticeConfig>): void {
    const next = normalizeConfigForChange(config, patch);
    if (next.category === 'weak-keys' && sessionWeakChars.length === 0) {
      config = next;
      stopTicker();
      liveAnnouncement = 'Complete a session first to collect weak keys from this session.';
      return;
    }
    rebuildSession(next, true, false);
  }

  function handleRestartSamePrompt(): void {
    stopTicker();
    if (snapshot.status === 'completed' || snapshot.status === 'cancelled') {
      rebuildSession(config, false);
      return;
    }
    engine.restart();
    adapter.setSessionId(engine.currentSessionId);
    lastStatus = 'idle';
    snapshot = engine.getSnapshot();
    cells = [...engine.getCells()];
    lastSyncedCaret = snapshot.caret.index;
    lastSyncedSessionId = snapshot.sessionId;
    liveAnnouncement = 'Session restarted.';
    queueMicrotask(() => stageRef?.focusInput());
  }

  function handleNextPassage(): void {
    rebuildSession(config, true);
  }

  function handleTogglePause(): void {
    if (snapshot.status === 'active') {
      engine.pause();
      liveAnnouncement = 'Session paused.';
    } else if (snapshot.status === 'paused') {
      engine.resume();
      liveAnnouncement = 'Session resumed.';
    }
    syncFromEngine();
  }

  function handleFinishZen(): void {
    engine.complete();
    syncFromEngine();
  }

  function handlePracticeWeakKeys(chars: string[]): void {
    sessionWeakChars = chars;
    const next = normalizeConfigForChange(config, {
      category: 'weak-keys',
      format: config.format === 'zen' ? 'words' : config.format,
    });
    rebuildSession(next, true);
  }

  function handleApplyCustomText(text: string): void {
    customText = text;
    showCustomModal = false;
    const next = normalizeConfigForChange(config, {
      category: 'custom',
      format: config.format === 'zen' || config.format === 'words' ? 'completion' : config.format,
    });
    rebuildSession(next, true);
  }

  function showPasteNotice(): void {
    pasteNotice = true;
    if (pasteTimer) clearTimeout(pasteTimer);
    pasteTimer = setTimeout(() => {
      pasteNotice = false;
    }, 3200);
  }

  const weakKeysEmpty = $derived(
    config.category === 'weak-keys' && sessionWeakChars.length === 0 && config.format !== 'zen'
  );

  onDestroy(() => {
    stopTicker();
    if (pasteTimer) clearTimeout(pasteTimer);
  });
</script>

<section class="text-workspace" aria-label="Text typing practice">
  {#if snapshot.status !== 'completed' && snapshot.status !== 'cancelled'}
    <TextConfigBar
      {config}
      isActive={snapshot.status === 'active'}
      hasWeakChars={sessionWeakChars.length > 0}
      onUpdate={handleConfigUpdate}
      onOpenCustom={() => {
        showCustomModal = true;
      }}
    />

    {#if weakKeysEmpty}
      <div class="empty-weak-state">
        <p>Complete a practice session first to collect your weak characters from this tab.</p>
        <button
          type="button"
          class="switch-btn"
          onclick={() => handleConfigUpdate({ category: 'words' })}
        >
          Practice common words
        </button>
      </div>
    {:else}
      <div class="stage-container">
        <TypingStage
          bind:this={stageRef}
          {config}
          {snapshot}
          {cells}
          {freeZen}
          {attribution}
          {adapter}
          {isFocused}
          {pasteNotice}
          {liveAnnouncement}
          onRestart={handleRestartSamePrompt}
          onTogglePause={handleTogglePause}
          onFinishZen={handleFinishZen}
          onEditCustom={() => {
            showCustomModal = true;
          }}
          onFocusStage={() => {
            isFocused = true;
          }}
        />
      </div>
    {/if}
  {:else}
    <TextResults
      {snapshot}
      {attribution}
      onRestart={handleRestartSamePrompt}
      onNext={handleNextPassage}
      onPracticeWeakKeys={handlePracticeWeakKeys}
    />
  {/if}
</section>

{#if showCustomModal}
  <CustomTextModal
    initialText={customText}
    onApply={handleApplyCustomText}
    onClose={() => {
      showCustomModal = false;
      queueMicrotask(() => stageRef?.focusInput());
    }}
  />
{/if}

<style>
  .text-workspace {
    flex: 1;
    width: 100%;
    max-width: var(--stage-max);
    margin: 0 auto;
    padding: clamp(1.75rem, 5vh, 3.5rem) var(--space-6) clamp(2rem, 5vh, 3.5rem);
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: clamp(2rem, 5.5vh, 3.75rem);
  }

  .stage-container {
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .empty-weak-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    text-align: center;
    color: var(--text-muted);
    padding: var(--space-10) var(--space-4);
    font-size: var(--text-base);
  }

  .switch-btn {
    min-height: 2.5rem;
    padding: 0 var(--space-5);
    border-radius: var(--radius-sm);
    background-color: var(--button);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .switch-btn:hover {
    background-color: var(--accent-hover);
  }

  @media (max-width: 719.98px) {
    .text-workspace {
      padding: var(--space-4) var(--space-4) var(--space-6);
      gap: var(--space-6);
    }
  }
</style>
