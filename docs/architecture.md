# Architecture

InTab Keys uses a small, layered architecture designed so domain logic, browser APIs, practice content, and Svelte UI stay cleanly separated.

## Layers

```text
src/
├── app/        # Root shell, header, footer, lightweight History routing
├── content/    # Shared selection/fingerprinting, text registry, lightweight code meta, and lazy code loaders/generators
├── core/       # Framework-independent typing engine, timing, scoring, validation
├── features/   # Feature views and workflows (InfoPage, text-practice, code-practice)
├── platform/   # Browser adapters (sessionStorage theme, keyboard/IME/Tab input adapter)
├── shared/     # Reusable components, constants, and cross-layer types
└── styles/     # Design tokens, light/dark themes, typography, base CSS
```

## Dependency rules

- `src/core/` has **zero** imports from Svelte, `src/platform/`, `src/features/`, `src/app/`, or browser DOM/storage globals. Time is injected via `MonotonicClock`.
- `src/platform/` isolates browser APIs (`localStorage`, `matchMedia`, future `indexedDB`, `serviceWorker`, `AudioContext`).
- `src/app/` and `src/features/` coordinate `core`, `platform`, and `shared` without circular dependencies.
- `tests/unit/` tests pure logic deterministically; `tests/e2e/` exercises the built app in Playwright.

## Phase 2 additions

Phase 2 adds `src/core/` (`validation/`, `timing/`, `typing/`, `scoring/`, `session/`, and `index.ts`). The existing Phase 1 shell remains unchanged until Phase 3 wires up the Text practice UI.

See [docs/typing-engine.md](typing-engine.md) for engine contracts and [docs/scoring.md](scoring.md) for exact formulas.
