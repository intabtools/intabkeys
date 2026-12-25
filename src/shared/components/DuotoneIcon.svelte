<script lang="ts" module>
  export type DuotoneIconName =
    | 'text'
    | 'code'
    | 'punctuation'
    | 'numbers'
    | 'symbols'
    | 'capitalization'
    | 'restart'
    | 'sliders'
    | 'privacy'
    | 'theme-light'
    | 'theme-dark'
    | 'next'
    | 'target'
    | 'pause'
    | 'play'
    | 'edit'
    | 'check';
</script>

<script lang="ts">
  interface Props {
    name: DuotoneIconName;
    size?: number;
    strokeWidth?: number;
    class?: string;
  }

  let { name, size = 18, strokeWidth = 1.8, class: className = '' }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  class={['duotone-icon', className]}
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'text'}
    <rect
      x="3"
      y="4"
      width="18"
      height="16"
      rx="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M6 8h12M12 8v10M9 18h6" />
  {:else if name === 'code'}
    <rect
      x="3"
      y="4"
      width="18"
      height="16"
      rx="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="m8.5 9.5-3 2.5 3 2.5m7-5 3 2.5-3 2.5m-2.3-7-2.4 9" />
  {:else if name === 'punctuation'}
    <circle
      cx="8"
      cy="11"
      r="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <circle
      cx="16.5"
      cy="11"
      r="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M8 8a3 3 0 1 1 0 6c0 2-1.2 3.2-2.6 4M16.5 8a3 3 0 1 1 0 6c0 2-1.2 3.2-2.6 4" />
  {:else if name === 'numbers'}
    <rect
      x="4"
      y="4"
      width="16"
      height="16"
      rx="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M6 9.5h12M6 14.5h12M10 6l-1.5 12M15.5 6 14 18" />
  {:else if name === 'symbols'}
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <circle cx="12" cy="12" r="3.5" />
    <path d="M15.5 8.5v5a2 2 0 0 0 4 0V12a7.5 7.5 0 1 0-3 6" />
  {:else if name === 'capitalization'}
    <rect
      x="2.5"
      y="4.5"
      width="19"
      height="15"
      rx="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M5.5 16.5 8.5 8l3 8.5M6.6 13.8h3.8" />
    <path d="M17.5 16.5v-4.2a2 2 0 0 0-3.8-.8M17.5 14a2.2 2.2 0 1 0-1.9 2.5" />
  {:else if name === 'restart'}
    <circle
      cx="12"
      cy="12"
      r="8"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9" />
  {:else if name === 'sliders'}
    <rect
      x="3"
      y="4"
      width="18"
      height="16"
      rx="3"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M6 8h4m4 0h4M6 16h8m4 0h0" />
    <circle cx="12" cy="8" r="2" />
    <circle cx="16" cy="16" r="2" />
  {:else if name === 'privacy'}
    <path
      d="M12 3 5 6v5.2c0 4.6 3 8.1 7 9.8 4-1.7 7-5.2 7-9.8V6l-7-3z"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
    <path d="m9.2 12.2 2 2 3.8-4" />
  {:else if name === 'theme-light'}
    <circle
      cx="12"
      cy="12"
      r="4.5"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
    <path
      d="M12 2.5v2.2m0 14.6v2.2M2.5 12h2.2m14.6 0h2.2M5.3 5.3l1.6 1.6m10.2 10.2 1.6 1.6m0-13.4-1.6 1.6M6.9 17.1l-1.6 1.6"
    />
  {:else if name === 'theme-dark'}
    <path
      d="M19.5 14.4A8 8 0 0 1 9.6 4.5a8 8 0 1 0 9.9 9.9z"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
  {:else if name === 'next'}
    <circle
      cx="12"
      cy="12"
      r="9"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="M7.5 12h9m-3.5-3.5 3.5 3.5-3.5 3.5" />
  {:else if name === 'target'}
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  {:else if name === 'pause'}
    <rect
      x="6"
      y="5"
      width="4.5"
      height="14"
      rx="1.5"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
    <rect
      x="13.5"
      y="5"
      width="4.5"
      height="14"
      rx="1.5"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
  {:else if name === 'play'}
    <path
      d="M7 5.5v13l11-6.5L7 5.5z"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
  {:else if name === 'edit'}
    <path
      d="m16.5 3.5 4 4-11 11H5.5v-4l11-11z"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
    />
    <path d="m14.5 5.5 4 4M4 21h16" />
  {:else if name === 'check'}
    <circle
      cx="12"
      cy="12"
      r="9"
      fill="currentColor"
      fill-opacity="var(--icon-duotone-opacity)"
      stroke="none"
    />
    <path d="m8 12.4 2.7 2.8 5.5-5.7" />
  {/if}
</svg>

<style>
  .duotone-icon {
    display: block;
    flex-shrink: 0;
  }
</style>
