# InTab Keys engineering instructions

InTab Keys is a free, open-source, privacy-first typing and programming practice website under InTab Tools (`https://keys.intabtools.in`). This file is intentionally tracked so human maintainers and coding assistants share the same permanent rules.

## Stack and architecture

- Svelte 5 (modern runes), Vite, strict TypeScript (`~6.0.2`), plain modern CSS with design tokens, and `@lucide/svelte`.
- No SvelteKit, runtime backend, database, analytics, telemetry, ads, CDN runtime assets, or AI services.
- Keep `src/core/` (added in Phase 2) independent of Svelte, DOM globals, browser storage, and UI components.
- Isolate browser APIs under `src/platform/`. Keep reusable primitives under `src/shared/` and views/features under `src/features/` and `src/app/`.
- Syntax highlighting (Phase 4) must run locally via `highlight.js` without executing practice code or injecting untrusted HTML.

## Node.js and commands

- Supported Node.js LTS baseline: `>=22.12.0` (CI uses Node 22).
- Install cleanly with `npm ci`.
- Commands: `npm run dev`, `npm run format:check`, `npm run lint`, `npm run check`, `npm test`, `npm run build`, `npm run preview`, `npm run test:e2e`.

## Branch lifecycle and commit workflow

- Permanent branches: `main` (stable production/release history) and `testing` (active development and integration). Never delete or rewrite either.
- Do not create additional branches or Git worktrees without explicit owner approval.
- Do not automatically stage, commit, amend, merge, push, tag, bump versions, or deploy. The owner stages and commits manually using SSH-signed commits and fast-forward integration when approved.
- Follow the InTab Tools area-based commit format (not Conventional Commits):
  `area: short description`
  Use a lowercase imperative verb, under 70 characters, with no trailing full stop. Use `area!: short description` for breaking changes.
- Supported areas: `core`, `ui`, `web`, `content`, `storage`, `offline`, `build`, `deps`, `ci`, `test`, `docs`, `logo`, `release`.

## Privacy and security

- All typing, scoring, custom content, preferences, and history must remain on the user's device.
- Preserve the restrictive Content Security Policy and security headers in `public/_headers`.
- Treat custom text, custom code, and imported backups as untrusted input. Never use `{@html}` for user or practice content.
- Distinguish local browser processing from standard static hosting requests in documentation.
- Follow `SECURITY.md` for private vulnerability reporting.

## Testing, UI, and documentation standards

- Keep automated unit, integration, browser, and accessibility tests in `tests/`. Run focused checks during development and full relevant checks at phase checkpoints.
- Test Chromium, Firefox, and WebKit at appropriate milestones. Never report automated WebKit tests as physical Safari verification.
- Inspect rendered UI in light and dark themes across desktop, tablet, and mobile viewports. Compilation alone does not verify visual quality or motion smoothness.
- Respect `prefers-reduced-motion` and keep transitions crisp and non-distracting. Never animate keystrokes in a way that introduces latency.
- Keep `AGENTS.md` and `docs/` concise and synchronized with implemented behavior. Do not duplicate content across files or create placeholder documentation for unbuilt features.
- Keep AI session files, scratch directories, local overrides, and generated test reports excluded via `.gitignore`.
- Never modify sibling repositories (such as `../intabpdf`) or introduce cross-repository dependencies, symlinks, or machine-specific paths.

## Writing and editorial standards

- Never use em dashes (Unicode `U+2014`) in project-authored content.
- Write concise, natural and professional English.
- Avoid generic AI-generated phrasing.
- Avoid unnecessary adjectives, promotional language and repetitive explanations.
- Prefer clear, descriptive interface labels.
- Avoid redundant badges, decorative tags and unnecessary helper text.
- Do not make unsupported claims about functionality, privacy, security or performance.
- Maintain consistent terminology throughout the application and documentation.
- Review all newly authored content against these standards before completing any task.
- Keep `scripts/check-editorial.mjs` (`npm run check:editorial`) passing. Exceptions are strictly limited to legally required notices, verbatim attributed quotations, and intentional Unicode correctness test fixtures. Never disable em-dash input handling in the typing engine or modify user-provided custom text.
