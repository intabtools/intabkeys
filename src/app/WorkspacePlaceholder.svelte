<script lang="ts">
  import { Code2, Type } from '@lucide/svelte';
  import type { PracticeMode } from '../shared/types/app.ts';

  interface Props {
    mode: PracticeMode;
  }

  let { mode }: Props = $props();

  const modeDetails = $derived(
    mode === 'text'
      ? {
          title: 'Text practice workspace',
          summary:
            'Common words, natural sentences, paragraphs, quotations, numbers, punctuation, symbols, weak-key drills, and custom text.',
          phaseNote: 'Scheduled for Phase 2 (core typing engine) and Phase 3 (text practice).',
          sample: 'the quick brown fox jumps over the lazy dog',
        }
      : {
          title: 'Code practice workspace',
          summary:
            '18 programming languages and formats with local syntax highlighting, preserved indentation, mixed-language drills, and custom code.',
          phaseNote: 'Scheduled for Phase 2 (core typing engine) and Phase 4 (code practice).',
          sample: 'function add(a: number, b: number): number {\n  return a + b;\n}',
        }
  );
</script>

<section class="workspace" aria-label={modeDetails.title}>
  {#key mode}
    <div class="workspace-stage">
      <div class="stage-heading">
        <span class="mode-badge">
          {#if mode === 'text'}
            <Type size={14} aria-hidden="true" />
          {:else}
            <Code2 size={14} aria-hidden="true" />
          {/if}
          <span>{mode === 'text' ? 'Text mode' : 'Code mode'}</span>
        </span>
        <span class="status-tag">Foundation build</span>
      </div>

      <h1 class="stage-title">{modeDetails.title}</h1>
      <p class="stage-summary">{modeDetails.summary}</p>

      <div class={['sample-preview', mode === 'code' && 'code']} aria-hidden="true">
        {#if mode === 'text'}
          <span class="sample-text">{modeDetails.sample}</span>
        {:else}
          <pre class="sample-code">{modeDetails.sample}</pre>
        {/if}
      </div>

      <p class="phase-note">{modeDetails.phaseNote}</p>
    </div>
  {/key}
</section>

<style>
  .workspace {
    flex: 1;
    width: 100%;
    max-width: var(--stage-max);
    margin: 0 auto;
    padding: clamp(2rem, 8vh, 5.5rem) var(--space-4) var(--space-10);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .workspace-stage {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    animation: stage-enter var(--duration-base) var(--ease-out);
  }

  .stage-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .mode-badge,
  .status-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.25rem 0.625rem;
    border-radius: var(--radius-pill);
    font-size: var(--text-xs);
    font-weight: 600;
  }

  .mode-badge {
    color: var(--accent);
    background-color: var(--accent-soft);
  }

  .status-tag {
    color: var(--text-muted);
    background-color: var(--surface-2);
    border: 1px solid var(--border);
  }

  .stage-title {
    font-size: clamp(1.375rem, 2.6vw, 1.75rem);
    font-weight: 650;
  }

  .stage-summary {
    max-width: 44rem;
    font-size: var(--text-base);
    color: var(--text-muted);
    line-height: 1.6;
  }

  .sample-preview {
    margin-top: var(--space-2);
    padding: var(--space-6) var(--space-6);
    border-radius: var(--radius-lg);
    border: 1px dashed var(--border-strong);
    background-color: var(--surface);
    color: var(--char-untyped);
  }

  .sample-text {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--text-typing);
    line-height: 1.6;
    letter-spacing: 0.01em;
    user-select: none;
  }

  .sample-code {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-typing-code);
    line-height: 1.65;
    white-space: pre-wrap;
    overflow-x: auto;
    user-select: none;
  }

  .phase-note {
    font-size: var(--text-sm);
    color: var(--text-subtle);
  }

  @keyframes stage-enter {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 719.98px) {
    .workspace {
      padding: var(--space-8) var(--space-3);
      justify-content: flex-start;
    }

    .sample-preview {
      padding: var(--space-4);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .workspace-stage {
      animation: none;
    }
  }
</style>
