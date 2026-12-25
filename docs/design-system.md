# Design system

InTab Keys shares the structural visual language and craftsmanship of the InTab Tools family while using its own teal brand identity rather than InTabPDF's cobalt palette.

## Brand palette

- **Primary brand color:** `#087F75` (teal)
- **Secondary brand accent:** `#99E4D7` (pastel mint)
- **Logo foreground:** `#FFFFFF`

## Responsive scaling and proportions

The application uses a standard `16px` root font size with fluid typing typography and no artificial CSS zoom or transform scaling. User-controlled browser zoom and accessibility text scaling work natively.

- **Header height:** `4rem` (`64px`) on desktop, aligned with the main container (`--container-max: 78rem`, matching `--stage-max: 78rem`).
- **Control heights:** `--control-height: 2.375rem` (`38px`) default, `--control-height-sm: 2.125rem` (`34px`) compact, `--touch-target: 2.75rem` (`44px`) on mobile viewports.
- **Brand mark and wordmark:** `30px` keyboard icon paired with `1.25rem` wordmark (**InTab** weight 700, _Keys_ weight 400 muted).
- **Typing typography:** `--text-typing: clamp(1.5rem, 2.5vw, 2.25rem)` (around `36px` at `1440px` desktop) and `--text-typing-code: clamp(1rem, 1.35vw, 1.21875rem)` (around `19.5px` on desktop).

## Colors, surface planes, and depth

Defined in `src/styles/tokens.css` and `src/styles/themes.css`:

- **Light theme:** Neutral-mist planes without an excessive green cast: footer (`#E5E9ED`), page floor (`#ECEFF2`), recessed wells (`#DFE5EA`), sticky header (`#F4F6F8` / `--header-glass`), tonal controls (`#F6F8FA`), crisp white foreground surfaces (`#FFFFFF`), and elevated popovers (`rgba(255, 255, 255, 0.96)`). Primary text `#111B20`, muted `#45545D`, subtle `#5A6A74`, button `#087F75` (`#FFFFFF` text), primary accent `#066B62`, caret `#087F75`.
- **Dark theme:** Neutral charcoal-slate planes with a restrained teal undertone: floor (`#0D1114`), footer (`#0F1418`), recessed wells and header (`#12181C` / `--header-glass`), surface (`#182026`), tonal controls (`#1D262D`), hover (`#243038`), active (`#2D3C45`), and elevated popovers (`rgba(27, 36, 43, 0.96)`). Primary text `#EEF2F5`, muted `#9FAFB9`, subtle `#8294A0`, primary accent and caret `#99E4D7`, button `#087F75` (`#FFFFFF` text).
- **Functional accent palette:** Teal stays reserved for brand identity, primary actions, live timer, and active typing focus. Secondary functional hues distinguish controls with restraint:
  - Text mode: blue (`--accent-text`, `#1D4ED8` light / `#60A5FA` dark).
  - Code mode: violet (`--accent-code`, `#6D28D9` light / `#A78BFA` dark).
  - Punctuation modifier: amber (`--accent-punctuation`, `#B45309` light / `#FBBF24` dark).
  - Numbers modifier: sky blue (`--accent-numbers`, `#0369A1` light / `#38BDF8` dark).
  - Symbols modifier: rose (`--accent-symbols`, `#BE185D` light / `#F472B6` dark).
  - Capitalization modifier: indigo (`--accent-capitalization`, `#4338CA` light / `#818CF8` dark), using the duotone `Aa` icon.
  - Progressive difficulty: green (`Easy`), blue (`Medium`), amber (`Hard`), and red (`Expert`) via `--accent-diff-*` tokens.
- **Static tactile lighting and elevation:** `--material-light`, `--material-shade`, `--material-skin`, `--accent-edge`, `--rim-highlight`, `--tonal-shadow` (soft filled controls), `--well-shadow` (recessed tracks and inputs), `--control-shadow` (elevated thumbs and hovered controls), `--action-shadow` (primary actions), `--shelf-shadow` (results frame), and `--surface-shadow` (popovers and dialogs).
- **Selective translucency:** `backdrop-filter` applies only to the sticky header, popovers, and modal backdrops when `prefers-reduced-transparency: no-preference` and `forced-colors: none`. Blanket opacity is never applied to readable toolbar labels; instead, `.toolbar-wrap.active-session` softens only container chrome via `--surface-toolbar-quiet` and `--border-quiet`.
- **Semantic colors:** Distinct from brand teal: green success (`#16794A` / `#6FD39F`), crimson danger (`#C6282E` / `#F87171`), amber warning (`#8F6500` / `#FBBF24`), and blue info (`#1C5FA8` / `#7CC0FF`).
- **Typing state tokens:** `--char-untyped`, `--char-active-word`, `--char-current`, `--active-word-bg`, `--char-correct`, `--char-incorrect`, `--char-incorrect-bg`, `--char-corrected`, `--caret-color`.
- **Theme initialization:** `public/theme-init.js` checks `sessionStorage` for a temporary manual override under `intabkeys.theme` and otherwise follows `prefers-color-scheme` before first paint, paired with matching critical background styles and `theme-color` meta tags in `index.html`. A single header button with a duotone sun or moon icon switches directly between light and dark themes (displaying the target action), preserves the override across reloads and navigation within the tab session, and resets to the device scheme in a new browser session. Device theme changes apply live while no manual override exists. Theme toggles temporarily set `data-theme-switching` on `:root` for one animation frame so colors snap cleanly without lagging mid-transition.

## Brand mark

`public/icons/favicon.svg` and `src/shared/components/BrandMark.svelte` use the InTab Tools rounded-square frame (`rx="230"` on a `1024x1024` viewBox) in `#087F75`, with a flat white keyboard silhouette containing rounded teal keys, a pastel mint (`#99E4D7`) highlighted top-right key, and a pastel mint spacebar. Zero gradients, shadows, or 3D effects. Final PNG/maskable PWA icon exports are planned for the offline/PWA release.

## Duotone iconography

`src/shared/components/DuotoneIcon.svelte` provides compact, reusable duotone SVG icons (`viewBox="0 0 24 24"`, `--icon-stroke: 1.8`, `--icon-duotone-opacity: 0.25`) using `currentColor` for automatic theme adaptation and functional accent coloring.

- Primary outlines use full stroke opacity while secondary backing shapes use `fill-opacity="var(--icon-duotone-opacity)"`.
- Used selectively for recognition: practice modes (`text`, `code`), word modifiers (`punctuation`, `numbers`, `symbols`, `capitalization`), privacy indicator, light/dark theme toggle (`theme-light`, `theme-dark`), custom target sliders, restart, pause/play, edit, next, and check.
- Text-only presets (durations, word counts, difficulty levels) stay free of decorative icons. Small structural indicators such as dropdown chevrons use simple monochrome strokes.
- Decorative SVGs carry `aria-hidden="true"` and `focusable="false"`.

## Controls and workspace rhythm

- **Two-row configuration toolbar:** Row 1 sits inside a recessed well (`--surface-2`, `--well-shadow`) holding test format and duration/word-count presets plus the custom target button. Row 2 holds tactile modifier toggles, the Content category selector, and the visible Difficulty selector.
- **Word modifier toggles:** `Punctuation`, `Numbers`, and `Symbols` are soft tonal filled toggle buttons with `aria-pressed`, functionally colored duotone icons, accent-tinted selected backgrounds, subtle matching borders, and a `.mod-dot` non-color indicator. Constant geometry prevents layout shift when toggling.
- **Difficulty selector:** Displayed inline using `SegmentedControl` with user-facing labels `Easy`, `Medium`, `Hard`, and `Expert`. The visible `Medium` label maps to the existing internal `'normal'` difficulty value to preserve scoring and configuration compatibility.
- **Vertical composition:** The workspace groups toolbar, live statistics, typing stage, and restart controls with intentional spacing (`justify-content: flex-start`, `gap: clamp(2rem, 5.5vh, 3.75rem)`) instead of mechanically stretching elements with `space-evenly`.

## Typing focus, alignment, and comfort

- **Active-word highlighting:** Applied to `.word-chars.is-active` using `--active-word-bg` and an outline `box-shadow` so word width never changes when moving forward or backward.
- **Prose justification:** On wide desktops (`min-width: 1024px`), cohesive prose passages (`sentences`, `paragraphs`, `quotes`, `exam`) without explicit newlines justify naturally across word spaces (`text-justify: inter-word`, `text-align-last: left`) while keeping character spacing untouched. Random `words` mode, explicit multiline passages, and narrower viewports remain naturally left-aligned to avoid excessive word gaps.
- **Error visibility beyond color:** Incorrect characters use crimson text, soft tinted backgrounds, and a bottom inset bar; corrected characters carry an amber bottom indicator; extra characters display inline inside `.extras`.

## Typography

The application uses local system UI (`--font-sans`) and monospace (`--font-mono`) stacks with zero external requests. Numeric readouts use `.tabular-nums`. Appropriately licensed local fonts (such as Liberation Sans/Mono) can be evaluated later.

## Motion tokens

- `--duration-instant: 80ms` (caret glide, character tint, press feedback)
- `--duration-fast: 140ms` (hover, border, color state)
- `--duration-base: 180ms` (segmented thumb, toolbar quiet transition)
- `--duration-slow: 220ms` (overlays)
- `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`
- `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`

All motion respects `prefers-reduced-motion: reduce` and `:root[data-reduced-motion='on']`, collapsing durations to `0ms` and disabling caret blinking. Caret movement uses GPU-composited `transform` and never delays input processing or scoring.

## Accessibility

- Visible `:focus-visible` outlines (`2px solid var(--focus-ring)`), plus `forced-colors` support.
- Minimum `44px` (`--touch-target`) interactive targets on mobile viewports.
- Roving `tabIndex` radiogroup navigation (`Arrow`, `Home`, `End`) on `SegmentedControl`.
- Icon-only buttons always carry descriptive `aria-label` and `title` attributes.
- A single status live region handles paste notices without per-keystroke screen-reader spam.
