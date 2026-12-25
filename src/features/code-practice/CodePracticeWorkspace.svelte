<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    TypingSessionEngine,
    getWeakCharacters,
    type CharacterState,
    type CodePracticeConfig,
    type SessionSnapshot,
  } from '../../core/index.ts';
  import { SessionAdaptiveState } from '../../content/code/adaptive.ts';
  import { getConstructsForLanguage } from '../../content/code/constructRegistry.ts';
  import {
    buildLineCountPromptLazy,
    buildMultiExercisePromptLazy,
    loadExercisesForSelection,
    pickCodeExerciseLazy,
  } from '../../content/code/loader.ts';
  import { getCodeLanguageDisplayName, getCodeLanguageMeta } from '../../content/code/meta.ts';
  import type {
    CodeExercise,
    CodeFocusMode,
    CodeLanguageId,
    CodeLanguageSelection,
  } from '../../content/code/types.ts';
  import { browserClock, createBrowserInputAdapter } from '../../platform/keyboard/inputAdapter.ts';
  import CodeConfigBar from './CodeConfigBar.svelte';
  import CodeResults from './CodeResults.svelte';
  import CodeStage from './CodeStage.svelte';
  import CustomCodeModal from './CustomCodeModal.svelte';
  import {
    CODE_DIFFICULTY_OPTIONS,
    DEFAULT_CODE_CONFIG,
    formatIndentLabel,
    indentStyleToTabBehavior,
    normalizeCodeConfigForChange,
  } from './config.ts';
  import { ensureGrammarLoaded, tokenizeCodeSync, type SyntaxTokenKind } from './highlighter.ts';

  const DEFAULT_CUSTOM_CODE = `function greet(name) {
  return \`Hello, \${name}!\`;
}`;

  interface PromptSegment {
    readonly code: string;
    readonly grammarId: string;
  }

  interface PromptBundle {
    readonly engine: TypingSessionEngine;
    readonly targetText: string;
    readonly languageLabel: string;
    readonly exerciseTitle: string;
    readonly indentLabel: string;
    readonly segments: readonly PromptSegment[];
    readonly isMixed: boolean;
  }

  let config = $state<CodePracticeConfig>({
    ...DEFAULT_CODE_CONFIG,
    behavior: { ...DEFAULT_CODE_CONFIG.behavior },
  });
  let availableExercises = $state<readonly CodeExercise[]>([]);
  let selectedExerciseId = $state<string | null>(null);
  let customCode = $state<string>(DEFAULT_CUSTOM_CODE);
  let customLanguage = $state<CodeLanguageId>('javascript');
  let isCustomMode = $state(false);
  let symbolDrill = $state(false);
  let focusMode = $state<CodeFocusMode>('mixed');
  let topicConstructId = $state<string | null>(null);
  let lastExerciseId: string | null = null;
  let activeExercise: CodeExercise | null = null;
  // Strictly in-memory session state (persistent history is disabled by default).
  const sessionAdaptive = new SessionAdaptiveState();
  let showCustomModal = $state(false);
  let isFocused = $state(false);
  let pasteNotice = $state(false);
  let liveAnnouncement = $state('');
  let syntaxTokens = $state<readonly (SyntaxTokenKind | null)[] | null>(null);
  let highlightRunId = 0;
  let loadRunId = 0;

  let seedCounter = 1;
  let tickTimer: ReturnType<typeof setInterval> | null = null;
  let pasteTimer: ReturnType<typeof setTimeout> | null = null;
  let lastStatus = 'idle';

  // Start with a valid lightweight zen engine while the selected language chunk loads lazily.
  let engine = new TypingSessionEngine({
    config: { ...DEFAULT_CODE_CONFIG, format: 'zen' },
    targetText: '',
    clock: browserClock,
  });
  let currentBundle = $state<Omit<PromptBundle, 'engine'>>({
    targetText: '',
    languageLabel: getCodeLanguageDisplayName(
      DEFAULT_CODE_CONFIG.language as CodeLanguageSelection
    ),
    exerciseTitle: 'Loading exercises...',
    indentLabel: '4 spaces',
    segments: [],
    isMixed: false,
  });

  const initialSnapshot = engine.getSnapshot();
  let snapshot = $state<SessionSnapshot>(initialSnapshot);
  let cells = $state<CharacterState[]>([...engine.getCells()]);
  let lastSyncedCaret = initialSnapshot.caret.index;
  let lastSyncedSessionId = initialSnapshot.sessionId;

  const freeZen = $derived(config.format === 'zen');
  let stageRef: CodeStage | null = $state(null);

  const difficultyLabel = $derived(
    CODE_DIFFICULTY_OPTIONS.find((item) => item.id === config.difficulty)?.label ??
      config.difficulty
  );

  const adapter = createBrowserInputAdapter(
    () => engine,
    {
      onUpdate: syncFromEngine,
      onRestart: handleRestartSamePrompt,
      onPasteBlocked: showPasteNotice,
      onFocusChange: (focused) => {
        isFocused = focused;
      },
    },
    { consumeTab: true }
  );

  function buildSegmentsFromExercises(
    exercises: readonly CodeExercise[],
    targetText: string
  ): PromptSegment[] {
    const segments: PromptSegment[] = [];
    let remaining = targetText;
    for (let i = 0; i < exercises.length && remaining.length > 0; i += 1) {
      const ex = exercises[i] as CodeExercise;
      const meta = getCodeLanguageMeta(ex.language);
      const grammarId = meta?.hljsGrammar ?? ex.language;
      if (remaining.startsWith(ex.code)) {
        segments.push({ code: ex.code, grammarId });
        remaining = remaining.slice(ex.code.length);
        if (remaining.startsWith('\n\n')) {
          segments.push({ code: '\n\n', grammarId: '' });
          remaining = remaining.slice(2);
        } else if (remaining.startsWith('\n')) {
          segments.push({ code: '\n', grammarId: '' });
          remaining = remaining.slice(1);
        }
      } else {
        segments.push({ code: remaining, grammarId });
        remaining = '';
      }
    }
    if (remaining.length > 0) {
      segments.push({ code: remaining, grammarId: '' });
    }
    return segments;
  }

  async function buildPromptBundleAsync(
    cfg: CodePracticeConfig,
    seed: number,
    exerciseId: string | null,
    customMode: boolean,
    customText: string,
    customLang: CodeLanguageId,
    useSymbolDrill: boolean,
    excludeId: string | null
  ): Promise<PromptBundle> {
    const langSel = cfg.language as CodeLanguageSelection;

    if (cfg.format === 'zen') {
      const meta = getCodeLanguageMeta(langSel === 'mixed' ? customLang : langSel);
      return {
        engine: new TypingSessionEngine({
          config: cfg,
          targetText: '',
          clock: browserClock,
        }),
        targetText: '',
        languageLabel: meta?.name ?? 'Code',
        exerciseTitle: 'Free typing',
        indentLabel: formatIndentLabel(meta?.defaultIndent ?? 'spaces-4'),
        segments: [],
        isMixed: false,
      };
    }

    if (customMode) {
      const meta = getCodeLanguageMeta(customLang);
      const safeCustom = customText.replace(/\r\n?/g, '\n').trimEnd() || DEFAULT_CUSTOM_CODE;
      const inferredIndent = safeCustom.includes('\t')
        ? 'tabs'
        : (meta?.defaultIndent ?? 'spaces-2');
      const cfgWithTab: CodePracticeConfig = {
        ...cfg,
        language: customLang,
        category: 'custom',
        behavior: {
          ...cfg.behavior,
          tabBehavior: indentStyleToTabBehavior(inferredIndent),
        },
      };
      return {
        engine: new TypingSessionEngine({
          config: cfgWithTab,
          targetText: safeCustom,
          clock: browserClock,
        }),
        targetText: safeCustom,
        languageLabel: meta?.name ?? customLang,
        exerciseTitle: 'Custom snippet',
        indentLabel: formatIndentLabel(inferredIndent),
        segments: [{ code: safeCustom, grammarId: meta?.hljsGrammar ?? 'javascript' }],
        isMixed: false,
      };
    }

    let exercises: readonly CodeExercise[];
    let targetText: string;

    if (cfg.format === 'completion') {
      const ex = await pickCodeExerciseLazy(langSel, cfg.difficulty, seed, exerciseId, {
        symbolDrill: useSymbolDrill,
        excludeId,
        focusMode,
        topicConstructId,
        weakChars: sessionAdaptive.getWeakChars(),
        constructCounts: sessionAdaptive.getConstructCountsSnapshot(),
      });
      exercises = [ex];
      targetText = ex.code;
    } else if (cfg.format === 'exercises') {
      const built = await buildMultiExercisePromptLazy(
        langSel,
        cfg.difficulty,
        cfg.exerciseCount ?? 3,
        seed,
        exerciseId,
        { symbolDrill: useSymbolDrill }
      );
      exercises = built.exercises;
      targetText = built.code;
    } else if (cfg.format === 'lines') {
      const built = await buildLineCountPromptLazy(
        langSel,
        cfg.difficulty,
        cfg.lineCount ?? 20,
        seed,
        exerciseId,
        { symbolDrill: useSymbolDrill }
      );
      exercises = built.exercises;
      targetText = built.code;
    } else {
      // Timed practice builds a generous buffer of unique curated + procedural exercises.
      const estCount = Math.max(5, Math.ceil((cfg.durationSeconds ?? 60) / 10));
      const built = await buildMultiExercisePromptLazy(
        langSel,
        cfg.difficulty,
        estCount,
        seed,
        exerciseId,
        { symbolDrill: useSymbolDrill }
      );
      exercises = built.exercises;
      targetText = built.code;
    }

    const firstEx = exercises[0];
    activeExercise = firstEx ?? null;
    if (firstEx) {
      lastExerciseId = firstEx.id;
    }
    const hasTabs = targetText.includes('\t');
    const indentStyle = hasTabs
      ? 'tabs'
      : (firstEx?.indentStyle ?? getCodeLanguageMeta(langSel)?.defaultIndent ?? 'spaces-4');

    const normalizedCfg: CodePracticeConfig = {
      ...cfg,
      behavior: {
        ...cfg.behavior,
        tabBehavior: indentStyleToTabBehavior(indentStyle),
      },
    };

    const segments = buildSegmentsFromExercises(exercises, targetText);
    const isMixed = langSel === 'mixed';
    const distinctLangs = new Set(exercises.map((e) => e.language));
    const languageLabel =
      exercises.length === 1 && firstEx
        ? isMixed
          ? `Mixed · ${getCodeLanguageMeta(firstEx.language)?.name ?? firstEx.language}`
          : (getCodeLanguageMeta(firstEx.language)?.name ?? firstEx.language)
        : isMixed && distinctLangs.size > 1
          ? `Mixed (${distinctLangs.size} langs)`
          : getCodeLanguageDisplayName(langSel);

    const exerciseTitle =
      exercises.length === 1 && firstEx
        ? firstEx.title
        : cfg.format === 'lines'
          ? `${cfg.lineCount ?? 20} lines`
          : `${exercises.length} exercises`;

    return {
      engine: new TypingSessionEngine({
        config: normalizedCfg,
        targetText,
        clock: browserClock,
      }),
      targetText,
      languageLabel,
      exerciseTitle,
      indentLabel: formatIndentLabel(indentStyle),
      segments,
      isMixed,
    };
  }

  async function highlightBundle(bundle: Omit<PromptBundle, 'engine'>): Promise<void> {
    const runId = ++highlightRunId;
    if (bundle.segments.length === 0 || bundle.targetText.length === 0) {
      syntaxTokens = null;
      return;
    }

    const uniqueGrammars = [
      ...new Set(bundle.segments.map((s) => s.grammarId).filter((g) => g.length > 0)),
    ];
    await Promise.all(uniqueGrammars.map((g) => ensureGrammarLoaded(g)));
    if (runId !== highlightRunId) return;

    const merged: (SyntaxTokenKind | null)[] = [];
    for (const seg of bundle.segments) {
      if (!seg.grammarId) {
        for (let i = 0; i < seg.code.length; i += 1) merged.push(null);
        continue;
      }
      const segTokens = tokenizeCodeSync(seg.code, seg.grammarId);
      if (segTokens && segTokens.length === seg.code.length) {
        for (let i = 0; i < segTokens.length; i += 1) merged.push(segTokens[i] ?? null);
      } else {
        for (let i = 0; i < seg.code.length; i += 1) merged.push(null);
      }
    }

    syntaxTokens = merged.length === bundle.targetText.length ? merged : null;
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
          if (activeExercise && !isCustomMode) {
            sessionAdaptive.recordExercise(activeExercise, getWeakCharacters(next.charStats, 1));
          }
          liveAnnouncement = `Session complete. ${Math.round(next.metrics.wpm)} words per minute, ${Math.round(next.metrics.accuracy)} percent accuracy.`;
        }
        lastStatus = next.status;
      }
    }, 200);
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
        liveAnnouncement = 'Code session started.';
      }
    } else {
      stopTicker();
      if (next.status === 'completed' && lastStatus !== 'completed') {
        if (activeExercise && !isCustomMode) {
          sessionAdaptive.recordExercise(activeExercise, getWeakCharacters(next.charStats, 1));
        }
        liveAnnouncement = `Session complete. ${Math.round(next.metrics.wpm)} words per minute, ${Math.round(next.metrics.accuracy)} percent accuracy.`;
      }
    }
    lastStatus = next.status;
  }

  async function rebuildSession(
    nextConfig: CodePracticeConfig,
    regenerate: boolean,
    exerciseId: string | null,
    focusStage = false,
    customMode = isCustomMode,
    useSymbolDrill = symbolDrill,
    excludeId: string | null = null
  ): Promise<void> {
    const runId = ++loadRunId;
    stopTicker();
    if (regenerate) seedCounter += 1;
    config = nextConfig;
    isCustomMode = customMode;
    symbolDrill = useSymbolDrill;
    selectedExerciseId = exerciseId;

    const [bundle, list] = await Promise.all([
      buildPromptBundleAsync(
        nextConfig,
        seedCounter,
        exerciseId,
        customMode,
        customCode,
        customLanguage,
        useSymbolDrill,
        excludeId
      ),
      nextConfig.language === 'mixed'
        ? Promise.resolve<readonly CodeExercise[]>([])
        : loadExercisesForSelection(
            nextConfig.language as CodeLanguageSelection,
            nextConfig.difficulty
          ),
    ]);
    if (runId !== loadRunId) return;

    availableExercises = list;
    engine = bundle.engine;
    currentBundle = {
      targetText: bundle.targetText,
      languageLabel: bundle.languageLabel,
      exerciseTitle: bundle.exerciseTitle,
      indentLabel: bundle.indentLabel,
      segments: bundle.segments,
      isMixed: bundle.isMixed,
    };
    adapter.setSessionId(engine.currentSessionId);
    lastStatus = 'idle';
    snapshot = engine.getSnapshot();
    cells = [...engine.getCells()];
    lastSyncedCaret = snapshot.caret.index;
    lastSyncedSessionId = snapshot.sessionId;
    liveAnnouncement = 'Code session ready.';
    void highlightBundle(currentBundle);

    if (focusStage) {
      queueMicrotask(() => stageRef?.focusInput());
    }
  }

  void rebuildSession(DEFAULT_CODE_CONFIG, false, null, false, false, false, null);

  function handleConfigUpdate(patch: Partial<CodePracticeConfig>): void {
    const next = normalizeCodeConfigForChange(config, patch);
    if (patch.language !== undefined) {
      if (patch.language === 'mixed') {
        topicConstructId = null;
        if (focusMode === 'topic') focusMode = 'mixed';
      } else {
        const topics = getConstructsForLanguage(patch.language as CodeLanguageId);
        topicConstructId = topics[0]?.id ?? null;
      }
    }
    const switchingLangOrDiff =
      patch.language !== undefined || patch.difficulty !== undefined || patch.format !== undefined;
    void rebuildSession(
      next,
      true,
      switchingLangOrDiff ? null : selectedExerciseId,
      false,
      patch.language !== undefined ? false : isCustomMode
    );
  }

  function handleChangeFocusMode(nextMode: CodeFocusMode): void {
    focusMode = nextMode;
    if (nextMode === 'topic' && config.language !== 'mixed' && !topicConstructId) {
      topicConstructId = getConstructsForLanguage(config.language as CodeLanguageId)[0]?.id ?? null;
    }
    void rebuildSession(config, true, null, false, false, false, lastExerciseId);
  }

  function handleChangeTopic(nextTopicId: string | null): void {
    topicConstructId = nextTopicId;
    void rebuildSession(config, true, null, false, false, false, lastExerciseId);
  }

  function handleSelectExercise(exerciseId: string | null): void {
    void rebuildSession(config, exerciseId === null, exerciseId, false, false);
  }

  function handleRestartSamePrompt(): void {
    stopTicker();
    engine.restart();
    adapter.setSessionId(engine.currentSessionId);
    lastStatus = 'idle';
    snapshot = engine.getSnapshot();
    cells = [...engine.getCells()];
    lastSyncedCaret = snapshot.caret.index;
    lastSyncedSessionId = snapshot.sessionId;
    liveAnnouncement = 'Code session restarted.';
    queueMicrotask(() => stageRef?.focusInput());
  }

  function handleNextExercise(): void {
    void rebuildSession(config, true, null, true, false, symbolDrill, lastExerciseId);
  }

  function handleToggleSymbolDrill(): void {
    const nextDrill = !symbolDrill;
    const nextCfg = normalizeCodeConfigForChange(config, {
      category: nextDrill ? 'symbols' : 'exercises',
    });
    void rebuildSession(nextCfg, true, null, false, false, nextDrill, lastExerciseId);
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

  function handleApplyCustomCode(code: string, lang: CodeLanguageId): void {
    customCode = code;
    customLanguage = lang;
    showCustomModal = false;
    const next = normalizeCodeConfigForChange(config, {
      format: config.format === 'zen' ? 'completion' : config.format,
      category: 'custom',
    });
    void rebuildSession(next, true, null, true, true);
  }

  function showPasteNotice(): void {
    pasteNotice = true;
    if (pasteTimer) clearTimeout(pasteTimer);
    pasteTimer = setTimeout(() => {
      pasteNotice = false;
    }, 3200);
  }

  onDestroy(() => {
    stopTicker();
    if (pasteTimer) clearTimeout(pasteTimer);
  });
</script>

<section class="code-workspace" aria-label="Code typing practice">
  {#if snapshot.status !== 'completed' && snapshot.status !== 'cancelled'}
    <CodeConfigBar
      {config}
      isActive={snapshot.status === 'active'}
      {availableExercises}
      {selectedExerciseId}
      {isCustomMode}
      {symbolDrill}
      {focusMode}
      {topicConstructId}
      onUpdate={handleConfigUpdate}
      onSelectExercise={handleSelectExercise}
      onChangeFocusMode={handleChangeFocusMode}
      onChangeTopic={handleChangeTopic}
      onToggleSymbolDrill={handleToggleSymbolDrill}
      onOpenCustom={() => {
        showCustomModal = true;
      }}
    />

    <div class="stage-container">
      <CodeStage
        bind:this={stageRef}
        {config}
        {snapshot}
        {cells}
        {syntaxTokens}
        {freeZen}
        languageLabel={currentBundle.languageLabel}
        {difficultyLabel}
        exerciseTitle={currentBundle.exerciseTitle}
        indentLabel={currentBundle.indentLabel}
        isMixed={currentBundle.isMixed}
        {adapter}
        {isFocused}
        {pasteNotice}
        {liveAnnouncement}
        onRestart={handleRestartSamePrompt}
        onNextExercise={handleNextExercise}
        onTogglePause={handleTogglePause}
        onFinishZen={handleFinishZen}
        onFocusStage={() => {
          isFocused = true;
        }}
      />
    </div>
  {:else}
    <CodeResults
      {snapshot}
      languageLabel={currentBundle.languageLabel}
      {difficultyLabel}
      exerciseTitle={currentBundle.exerciseTitle}
      onRestart={handleRestartSamePrompt}
      onNext={handleNextExercise}
    />
  {/if}
</section>

{#if showCustomModal}
  <CustomCodeModal
    initialCode={customCode}
    initialLanguage={customLanguage}
    onApply={handleApplyCustomCode}
    onClose={() => {
      showCustomModal = false;
      queueMicrotask(() => stageRef?.focusInput());
    }}
  />
{/if}

<style>
  .code-workspace {
    flex: 1;
    width: 100%;
    max-width: var(--stage-max);
    margin: 0 auto;
    padding: clamp(1.75rem, 4.5vh, 3rem) var(--space-6) clamp(2rem, 5vh, 3.25rem);
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: clamp(1.75rem, 4.5vh, 3rem);
  }

  .stage-container {
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  @media (max-width: 719.98px) {
    .code-workspace {
      padding: var(--space-4) var(--space-4) var(--space-6);
      gap: var(--space-5);
    }
  }
</style>
