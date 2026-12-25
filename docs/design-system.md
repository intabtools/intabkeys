# Design system

InTab Keys shares the structural visual language of the InTab Tools family while using its own teal brand identity rather than InTabPDF's cobalt palette.

## Brand palette

- **Primary brand color:** `#087F75` (teal)
- **Secondary brand accent:** `#99E4D7` (pastel mint)
- **Logo foreground:** `#FFFFFF`

## Colors and themes

Defined in `src/styles/tokens.css` and `src/styles/themes.css`:

- **Light theme:** background `#F2F7F6`, surface `#FFFFFF`, secondary surface `#E5EEEC`, border `#D0DFDD`, primary text `#0C2020`, muted text `#445B5A`, subtle text `#556D6B`, button `#087F75` (`#FFFFFF` text), accent text `#066B62` (for >=5.5:1 contrast on `#E0F3F0` soft fills), caret `#087F75`.
- **Dark theme:** background `#0B1212`, surface `#121B1B`, secondary surface `#192626`, border `#243636`, primary text `#EBF4F3`, muted text `#96B0AD`, subtle text `#7C9895`, accent/caret `#99E4D7`, button `#087F75` (`#FFFFFF` text).
- **Semantic colors:** Distinct from brand teal — green success (`#16794A` / `#6FD39F`), crimson danger (`#C6282E` / `#F87171`), amber warning (`#8F6500` / `#FBBF24`), and clear blue info (`#1C5FA8` / `#7CC0FF`).
- **Typing state tokens:** `--char-untyped`, `--char-correct`, `--char-incorrect`, `--char-incorrect-bg`, `--char-corrected`, `--caret-color`. Typing correctness must also be signaled beyond color (e.g., underlines, background highlights, caret position).
- **Theme initialization:** `public/theme-init.js` resolves `intabkeys.theme` from `localStorage` (falling back to `prefers-color-scheme`) before first paint, paired with matching critical background styles and `theme-color` meta tags in `index.html`.

## Brand mark

`public/icons/favicon.svg` and `src/shared/components/BrandMark.svelte` use the InTab Tools rounded-square frame (`rx="230"` on a `1024×1024` viewBox) in `#087F75`, with a flat white keyboard silhouette containing rounded teal keys, a pastel mint (`#99E4D7`) highlighted top-right key, and a pastel mint spacebar. Zero gradients, shadows, or 3D effects. Final PNG/maskable PWA icon exports remain scheduled for Phase 6. The wordmark renders **InTab** (weight 700) _Keys_ (weight 400, muted).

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
