# Roadmap and status

| Phase                              | Scope                                                                                                                | Status                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| **0: Discovery and architecture**  | Repo inspection, InTabPDF reference study, stack and architecture approval                                           | Completed                            |
| **1: Application foundation**      | Svelte 5 + Vite + strict TS, tooling, tokens, brand mark, shell, CI, security headers, base docs                     | Completed (`e8f2ac5`)                |
| **2: Core typing engine**          | Pure `src/core/` engine, timing, scoring formulas, IME/Unicode/indentation rules, deterministic tests                | Completed (`4bbec80`)                |
| **3: Text practice**               | Text mode UI, English content categories, test formats, results, restart/focus handling                              | Completed (`b07a06d`)                |
| **4: Code practice**               | 18 languages (180 curated exercises, 32/32 symbols), lazy loaders, 5-family generator, Mixed/Symbols, `highlight.js` | Implemented (awaiting review/commit) |
| **5: Settings, history and stats** | Local preferences, IndexedDB history/migrations, personal bests, export/import/reset                                 | Planned                              |
| **6: Offline, privacy and a11y**   | Service worker caching and safe updates, privacy audit, Firefox/WebKit checks, performance budgets                   | Planned                              |
| **7: Release readiness**           | Full verification sweep, license audit, rendered review, SEO finalization, release report                            | Planned                              |

## Deferred items

- Bundled local fonts (e.g., Liberation Sans/Mono) deferred until typing/appearance phases.
- Service worker implementation deferred until Phase 6 so caching strategy is finalized using measured asset sizes.
- PNG/maskable PWA icon exports deferred until icon sizing review in Phase 6/7 (`public/icons/favicon.svg` is currently included).
- Expanding the curated code library from 180 exercises (10 per language, including 1 deeper module per language) toward the post-release 2,700-exercise target (50 beginner / 50 intermediate / 50 advanced per language) in reviewed batches.
- Procedural generator v2 covers 5 distinct families (`numeric-reducer`, `data-record`, `lookup-counter`, `validation-guard`, `symbol-drill`) across 18 languages (`887/900` unique, `1.44%` exact duplicates in stress sampling; `113` unique structural templates).
- Optional future evaluation of MIT-licensed `TheAlgorithms` repositories (with per-repo notices) or dev-time `Tree-sitter` / `fast-check` validation. Rosetta Code (GNU FDL) and mixed-license scraped corpora such as CodeSearchNet are excluded from direct import.
