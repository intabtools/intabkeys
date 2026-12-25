<script lang="ts">
  import { X } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import { CODE_LANGUAGE_GROUPS, getCodeLanguagesMeta } from '../../content/code/meta.ts';
  import type { CodeLanguageId } from '../../content/code/types.ts';

  interface Props {
    initialCode: string;
    initialLanguage: CodeLanguageId;
    onApply: (code: string, language: CodeLanguageId) => void;
    onClose: () => void;
  }

  let { initialCode, initialLanguage, onApply, onClose }: Props = $props();
  let draft = $state('');
  let language = $state<CodeLanguageId>('python');
  let error = $state('');
  let textareaEl: HTMLTextAreaElement | null = $state(null);

  const allLanguages = getCodeLanguagesMeta();

  const stats = $derived.by(() => {
    const normalized = draft.replace(/\r\n?/g, '\n').replace(/\s+$/, '');
    const chars = normalized.length;
    const lines = normalized.length > 0 ? normalized.split('\n').length : 0;
    return { chars, lines };
  });

  onMount(() => {
    draft = initialCode;
    language = initialLanguage;
    textareaEl?.focus();
  });

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  }

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const cleaned = draft.replace(/\r\n?/g, '\n').trimEnd();
    if (cleaned.trim().length === 0) {
      error = 'Enter at least one line of code to practice.';
      return;
    }
    if (cleaned.length > 20_000) {
      error = 'Custom code is limited to 20,000 characters.';
      return;
    }
    onApply(cleaned, language);
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<div
  class="modal-backdrop"
  role="presentation"
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="custom-code-title">
    <div class="modal-header">
      <h2 id="custom-code-title">Custom code</h2>
      <button type="button" class="icon-btn" aria-label="Close dialog" onclick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>

    <form class="modal-body" onsubmit={handleSubmit}>
      <div class="field-row">
        <label class="field-label" for="custom-code-language">Syntax highlighting</label>
        <select
          id="custom-code-language"
          class="lang-select"
          bind:value={language}
          aria-label="Syntax highlighting language"
        >
          {#each CODE_LANGUAGE_GROUPS as group (group)}
            <optgroup label={group}>
              {#each allLanguages.filter((l) => l.group === group) as lang (lang.id)}
                <option value={lang.id}>{lang.name}</option>
              {/each}
            </optgroup>
          {/each}
        </select>
      </div>

      <label class="field-label" for="custom-code-textarea">
        Paste or type your snippet below. It is never executed or sent off your device.
      </label>
      <textarea
        bind:this={textareaEl}
        id="custom-code-textarea"
        class="custom-textarea"
        rows="9"
        spellcheck="false"
        placeholder="Paste or type a code snippet here"
        bind:value={draft}></textarea>

      <div class="modal-meta">
        <span class="meta-count tabular-nums">{stats.lines} lines · {stats.chars} chars</span>
        {#if error}
          <span class="meta-error" role="alert">{error}</span>
        {/if}
      </div>

      <div class="modal-actions">
        <button type="button" class="secondary-btn" onclick={onClose}>Cancel</button>
        <button type="submit" class="primary-btn">Start practice</button>
      </div>
    </form>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-dialog);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-4);
    background-color: rgba(6, 16, 16, 0.56);
    animation: fade-in var(--duration-fast) var(--ease-standard);
  }

  @media (prefers-reduced-transparency: no-preference) and (forced-colors: none) {
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .modal-backdrop {
        -webkit-backdrop-filter: blur(4px);
        backdrop-filter: blur(4px);
      }
    }
  }

  .modal-dialog {
    width: 100%;
    max-width: 42rem;
    background-color: var(--surface-elevated);
    background-image: var(--material-skin);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-xl);
    box-shadow: var(--surface-shadow);
    overflow: hidden;
    animation: dialog-enter var(--duration-base) var(--ease-out);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4) var(--space-5);
    border-bottom: 1px solid var(--border);
  }

  .modal-header h2 {
    font-size: var(--text-lg);
  }

  .modal-body {
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .field-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .field-label {
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .lang-select {
    min-height: 2.25rem;
    padding: 0 0.75rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background-color: var(--surface-tonal);
    color: var(--text);
    font-family: inherit;
    font-size: var(--text-sm);
    font-weight: 550;
  }

  .custom-textarea {
    width: 100%;
    min-height: 11rem;
    padding: var(--space-3);
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    line-height: 1.6;
    tab-size: 4;
    resize: vertical;
  }

  .custom-textarea:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .modal-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    font-size: var(--text-xs);
  }

  .meta-count {
    color: var(--text-subtle);
  }

  .meta-error {
    color: var(--danger);
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-1);
  }

  .primary-btn,
  .secondary-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.5rem;
    padding: 0 var(--space-5);
    border-radius: var(--radius-sm);
    font-size: var(--text-sm);
    font-weight: 600;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .primary-btn {
    background-color: var(--button);
    color: var(--button-text);
    box-shadow: var(--action-shadow);
  }

  .primary-btn:hover {
    background-color: var(--accent-hover);
  }

  .secondary-btn {
    background-color: var(--surface-tonal);
    color: var(--text);
    box-shadow: var(--tonal-shadow);
  }

  .secondary-btn:hover {
    background-color: var(--surface-hover);
  }

  .primary-btn:active,
  .secondary-btn:active {
    transform: scale(0.985);
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes dialog-enter {
    from {
      opacity: 0;
      transform: translateY(6px) scale(0.99);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .modal-backdrop,
    .modal-dialog {
      animation: none;
    }
  }
</style>
