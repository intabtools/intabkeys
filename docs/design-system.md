# Design system

InTab Keys shares the visual language of InTab Tools while keeping the workspace focused on typing rather than document management.

## Colors and themes

Defined in `src/styles/tokens.css` and `src/styles/themes.css`:

- **Light theme:** background `#F2F4FA`, surface `#FFFFFF`, secondary surface `#E7EAF5`, border `#D9DDEC`, primary text `#0E1330`, muted text `#555C7A`, accent/button `#0B2EA8`.
- **Dark theme:** background `#0C0E18`, surface `#141824`, secondary surface `#1C2132`, border `#2B3349`, primary text `#EEF1FA`, muted text `#9BA4C2`, accent `#AAB8FF`, button `#4F63F0`.
- **Typing state tokens:** `--char-untyped`, `--char-correct`, `--char-incorrect`, `--char-incorrect-bg`, `--char-corrected`, `--caret-color`. Typing correctness must also be signaled beyond color (e.g., underlines, background highlights, caret position).
- **Theme initialization:** `public/theme-init.js` resolves `intabkeys.theme` from `localStorage` (falling back to `prefers-color-scheme`) before first paint.

## Brand mark

`public/icons/favicon.svg` and `src/shared/components/BrandMark.svelte` use the InTab Tools rounded-square `#0B2EA8` frame with a white/periwinkle keycap and prompt caret (`>_`). The wordmark renders **InTab** (weight 700) _Keys_ (weight 400, muted).

## Typography

Phase 1 uses local system UI (`--font-sans`) and monospace (`--font-mono`) stacks with zero external requests. Numeric readouts use `.tabular-nums`. Appropriately licensed local fonts (such as Liberation Sans/Mono) can be evaluated during later phases.

## Motion tokens

- `--duration-instant: 80ms` (press feedback)
- `--duration-fast: 120ms` (hover, color state)
- `--duration-base: 180ms` (mode thumb, view transitions)
- `--duration-slow: 240ms` (larger overlays)
- `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`
- `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`

All motion respects `prefers-reduced-motion: reduce` and `:root[data-reduced-motion='on']`, collapsing durations to `0ms`. Prefer `transform` and `opacity` transitions; never introduce per-keystroke latency.

## Accessibility

- Visible `:focus-visible` outlines (`2px solid var(--focus-ring)`), plus `forced-colors` support.
- Minimum `44px` (`--touch-target`) interactive targets on mobile viewports.
- Roving `tabIndex` radiogroup navigation (`Arrow`, `Home`, `End`) on `SegmentedControl`.
- Icon-only buttons always carry descriptive `aria-label` and `title` attributes.
