# Roadmap and status

| Phase                              | Scope                                                                                                        | Status                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| **0: Discovery and architecture**  | Repo inspection, InTabPDF reference study, stack and architecture approval                                   | Completed                            |
| **1: Application foundation**      | Svelte 5 + Vite + strict TS, tooling, tokens, brand mark, shell, CI, security headers, base docs             | Completed (`e8f2ac5`)                |
| **2: Core typing engine**          | Pure `src/core/` engine, timing, scoring formulas, IME/Unicode/indentation rules, deterministic tests        | Completed (`4bbec80`)                |
| **3: Text practice**               | Text mode UI, English content categories, test formats, results, restart/focus handling                      | Implemented (awaiting review/commit) |
| **4: Code practice**               | Content registry, 18 languages (8-12 initial exercises each), local `highlight.js` overlay, multiline/indent | Planned                              |
| **5: Settings, history and stats** | Local preferences, IndexedDB history/migrations, personal bests, export/import/reset                         | Planned                              |
| **6: Offline, privacy and a11y**   | Service worker caching and safe updates, privacy audit, Firefox/WebKit checks, performance budgets           | Planned                              |
| **7: Release readiness**           | Full verification sweep, license audit, rendered review, SEO finalization, release report                    | Planned                              |

## Deferred items from Phase 1

- `highlight.js` installation deferred until Phase 4 when Code syntax highlighting is implemented.
- Bundled local fonts (e.g., Liberation Sans/Mono) deferred until typing/appearance phases.
- Service worker implementation deferred until Phase 6 so caching strategy is finalized using measured asset sizes.
- PNG/maskable PWA icon exports deferred until icon sizing review in Phase 6/7 (`public/icons/favicon.svg` is currently included).
