<script lang="ts" module>
  import type { Snippet } from 'svelte';

  export interface SegmentOption<V extends string> {
    value: V;
    label: string;
    ariaLabel?: string;
    icon?: Snippet;
  }
</script>

<script lang="ts" generics="T extends string">
  interface Props {
    options: SegmentOption<T>[];
    value: T;
    ariaLabel: string;
    onChange: (value: T) => void;
    compact?: boolean;
  }

  let { options, value, ariaLabel, onChange, compact = false }: Props = $props();
  let buttons: Array<HTMLButtonElement | null> = $state([]);

  const activeIndex = $derived(
    Math.max(
      0,
      options.findIndex((option) => option.value === value)
    )
  );

  function selectByIndex(index: number): void {
    const target = options[index];
    if (!target) return;
    buttons[index]?.focus();
    if (target.value !== value) {
      onChange(target.value);
    }
  }

  function handleKeyDown(event: KeyboardEvent, currentIndex: number): void {
    const count = options.length;
    if (count === 0) return;

    let nextIndex: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % count;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (currentIndex - 1 + count) % count;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = count - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    selectByIndex(nextIndex);
  }
</script>

<div
  class={['segmented', compact && 'compact']}
  role="radiogroup"
  aria-label={ariaLabel}
  style="--segment-count: {options.length}; --active-index: {activeIndex};"
>
  <span class="segment-thumb" aria-hidden="true"></span>
  {#each options as option, index (option.value)}
    <button
      bind:this={buttons[index]}
      type="button"
      role="radio"
      class={['segment-item', option.value === value && 'active']}
      aria-checked={option.value === value}
      aria-label={option.ariaLabel ?? option.label}
      tabindex={index === activeIndex ? 0 : -1}
      onclick={() => selectByIndex(index)}
      onkeydown={(event) => handleKeyDown(event, index)}
    >
      {#if option.icon}
        <span class="segment-icon" aria-hidden="true">
          {@render option.icon()}
        </span>
      {/if}
      <span>{option.label}</span>
    </button>
  {/each}
</div>

<style>
  .segmented {
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(var(--segment-count), minmax(0, 1fr));
    align-items: center;
    padding: 3px;
    border-radius: var(--radius-md);
    background-color: var(--surface-2);
    border: 1px solid var(--border);
    min-width: 0;
  }

  .segment-thumb {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc((100% - 6px) / var(--segment-count));
    border-radius: calc(var(--radius-md) - 3px);
    background-color: var(--surface);
    box-shadow: var(--shadow-sm);
    transform: translateX(calc(var(--active-index) * 100%));
    transition: transform var(--duration-base) var(--ease-out);
    pointer-events: none;
  }

  .segment-item {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-height: 2rem;
    padding: 0 0.875rem;
    border-radius: calc(var(--radius-md) - 3px);
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--text-muted);
    white-space: nowrap;
    transition: color var(--duration-fast) var(--ease-standard);
  }

  .segmented.compact .segment-item {
    min-height: 1.875rem;
    padding: 0 0.75rem;
  }

  .segment-item:hover:not(.active) {
    color: var(--text);
  }

  .segment-item.active {
    color: var(--accent);
    font-weight: 600;
  }

  .segment-icon {
    display: inline-flex;
    align-items: center;
  }

  @media (max-width: 719.98px) {
    .segment-item,
    .segmented.compact .segment-item {
      min-height: 2.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .segment-thumb {
      transition: none;
    }
  }
</style>
