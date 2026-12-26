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
  class={['brand-mark', className]}
  preserveAspectRatio="xMidYMid meet"
  focusable="false"
>
  <rect width="1024" height="1024" rx="230" fill="#087F75" />
  <rect x="148" y="256" width="728" height="512" rx="112" fill="#FFFFFF" />
  <rect x="224" y="332" width="117" height="96" rx="28" fill="#087F75" />
  <rect x="377" y="332" width="117" height="96" rx="28" fill="#087F75" />
  <rect x="530" y="332" width="117" height="96" rx="28" fill="#087F75" />
  <rect x="683" y="332" width="117" height="96" rx="28" fill="#99E4D7" />
  <rect x="224" y="464" width="168" height="96" rx="28" fill="#087F75" />
  <rect x="428" y="464" width="168" height="96" rx="28" fill="#087F75" />
  <rect x="632" y="464" width="168" height="96" rx="28" fill="#087F75" />
  <rect x="224" y="596" width="117" height="96" rx="28" fill="#087F75" />
  <rect x="377" y="596" width="270" height="96" rx="28" fill="#99E4D7" />
  <rect x="683" y="596" width="117" height="96" rx="28" fill="#087F75" />
</svg>

<style>
  .brand-mark {
    display: block;
    flex-shrink: 0;
  }
</style>
