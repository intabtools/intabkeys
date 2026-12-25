<script lang="ts">
  import { X } from '@lucide/svelte';
  import { onMount } from 'svelte';

  interface Props {
    initialText: string;
    onApply: (text: string) => void;
    onClose: () => void;
  }

  let { initialText, onApply, onClose }: Props = $props();
  let draft = $state('');
  let error = $state('');
  let textareaEl: HTMLTextAreaElement | null = $state(null);

  const stats = $derived.by(() => {
    const trimmed = draft.replace(/\r\n?/g, '\n').trimEnd();
    const chars = trimmed.length;
    const words = trimmed ? trimmed.trim().split(/\s+/).length : 0;
    return { chars, words };
  });

  onMount(() => {
    draft = initialText;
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
      error = 'Enter at least one character to practice.';
      return;
    }
    if (cleaned.length > 20_000) {
      error = 'Custom text is limited to 20,000 characters.';
      return;
    }
    onApply(cleaned);
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<div
  class="modal-backdrop"
  role="presentation"
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="custom-text-title">
    <div class="modal-header">
      <h2 id="custom-text-title">Custom text</h2>
      <button type="button" class="icon-btn" aria-label="Close dialog" onclick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>

    <form class="modal-body" onsubmit={handleSubmit}>
      <label class="field-label" for="custom-practice-textarea">
        Type or paste your practice passage. It stays strictly on your device.
      </label>
      <textarea
        bind:this={textareaEl}
        id="custom-practice-textarea"
        class="custom-textarea"
        rows="7"
        placeholder="Paste an article, notes, or study material..."
        bind:value={draft}></textarea>

      <div class="modal-meta">
        <span class="meta-count tabular-nums">{stats.words} words · {stats.chars} chars</span>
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
    max-width: 38rem;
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

  .field-label {
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .custom-textarea {
    width: 100%;
    min-height: 10rem;
    padding: var(--space-3);
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    line-height: 1.6;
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
    transform: scale(0.98);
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
