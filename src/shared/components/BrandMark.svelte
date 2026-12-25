<script lang="ts">
  interface Props {
    size?: number;
    class?: string;
  }

  let { size = 28, class: className = '' }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 1024 1024"
  aria-hidden="true"
  class="brand-mark {className}"
  preserveAspectRatio="xMidYMid meet"
>
  <rect width="1024" height="1024" rx="230" fill="#0B2EA8" />
  <rect x="176" y="264" width="672" height="572" rx="132" fill="#AAB8FF" />
  <rect x="176" y="188" width="672" height="560" rx="124" fill="#FFFFFF" />
  <path
    d="M348 356 L496 468 L348 580"
    fill="none"
    stroke="#0B2EA8"
    stroke-width="68"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <rect x="528" y="516" width="168" height="64" rx="32" fill="#AAB8FF" />
</svg>

<style>
  .brand-mark {
    display: block;
    flex-shrink: 0;
  }
</style>
