<script lang="ts" module>
  import type { Snippet } from 'svelte';

  export interface SegmentOption<V extends string> {
    value: V;
    label: string;
    ariaLabel?: string;
    icon?: Snippet;
    accent?: string;
    accentSoft?: string;
    accentEdge?: string;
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

  const activeOption = $derived(options[activeIndex]);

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
  style="--segment-count: {options.length}; --active-index: {activeIndex}; --thumb-accent: {activeOption?.accent ??
    'var(--accent)'}; --thumb-bg: {activeOption?.accentSoft ??
    'var(--surface)'}; --thumb-edge: {activeOption?.accentEdge ?? 'var(--border)'};"
>
  <span class="segment-thumb" aria-hidden="true"></span>
  {#each options as option, index (option.value)}
    <button
      bind:this={buttons[index]}
      type="button"
      role="radio"
      class={['segment-item', option.value === value && 'active']}
      style={option.accent ? `--item-accent: ${option.accent};` : undefined}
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
    padding: 4px;
    border-radius: var(--radius-md);
    background-color: var(--surface-2);
    box-shadow: var(--well-shadow);
    min-width: 0;
  }

  .segment-thumb {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc((100% - 8px) / var(--segment-count));
    border-radius: calc(var(--radius-md) - 3px);
    background-color: var(--surface);
    background-image: linear-gradient(var(--thumb-bg), var(--thumb-bg)), var(--material-skin);
    border: 1px solid var(--thumb-edge);
    box-shadow: var(--control-shadow);
    transform: translateX(calc(var(--active-index) * 100%));
    transition:
      transform var(--duration-base) var(--ease-out),
      border-color var(--duration-fast) var(--ease-standard),
      background-image var(--duration-fast) var(--ease-standard);
    pointer-events: none;
  }

  .segment-item {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4375rem;
    min-height: 2.25rem;
    padding: 0 1.0625rem;
    border-radius: calc(var(--radius-md) - 3px);
    font-size: 0.90625rem;
    font-weight: 500;
    color: var(--text-muted);
    white-space: nowrap;
    transition:
      color var(--duration-fast) var(--ease-standard),
      transform var(--duration-instant) var(--ease-standard);
  }

  .segmented.compact .segment-item {
    min-height: 2.125rem;
    padding: 0 0.9375rem;
    font-size: var(--text-sm);
  }

  .segment-item:hover:not(.active) {
    color: var(--text);
  }

  .segment-item:active {
    transform: scale(0.98);
  }

  .segment-item.active {
    color: var(--thumb-accent);
    font-weight: 600;
  }

  .segment-icon {
    display: inline-flex;
    align-items: center;
    color: var(--item-accent, currentColor);
    opacity: 0.88;
    transition:
      color var(--duration-fast) var(--ease-standard),
      opacity var(--duration-fast) var(--ease-standard);
  }

  .segment-item.active .segment-icon {
    opacity: 1;
  }

  @media (max-width: 719.98px) {
    .segment-item,
    .segmented.compact .segment-item {
      min-height: 2.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .segment-thumb,
    .segment-item {
      transition: none;
    }
  }
</style>
