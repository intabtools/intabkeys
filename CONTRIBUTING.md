# Contributing to InTab Keys

Thanks for contributing to InTab Keys. Please report security or privacy bugs privately using [SECURITY.md](SECURITY.md).

## Requirements

- Node.js `>=22.12.0` (Node 22 LTS matches CI)
- npm (`npm ci` for reproducible installs)
- Playwright browsers for E2E checks (`npx playwright install chromium`)

## Local setup

```bash
git clone https://github.com/intabtools/intabkeys.git
cd intabkeys
npm ci
npm run dev
```

## Commands

| Task                     | Command                |
| ------------------------ | ---------------------- |
| Development server       | `npm run dev`          |
| Format check             | `npm run format:check` |
| Auto-format              | `npm run format`       |
| Lint                     | `npm run lint`         |
| Type & Svelte check      | `npm run check`        |
| Unit & integration tests | `npm test`             |
| Production build         | `npm run build`        |
| Preview built app        | `npm run preview`      |
| Browser tests            | `npm run test:e2e`     |

## Branch and commit conventions

- `main` holds stable releases; `testing` is the active development and integration branch. Open pull requests against `testing`.
- Use the InTab Tools area-based commit format: `area: short description` (lowercase imperative verb, under 70 characters, no final full stop). Add `!` for breaking changes (`area!: ...`).

| Area       | Scope                                                            |
| ---------- | ---------------------------------------------------------------- |
| `core:`    | Framework-independent typing engine, timing, scoring, validation |
| `ui:`      | Svelte components, layout, styling, themes, accessibility        |
| `web:`     | Shell routing, HTML metadata, hosting headers, SEO               |
| `content:` | Text/code datasets, metadata, content registry                   |
| `storage:` | `localStorage`, IndexedDB, backup export/import                  |
| `offline:` | Service worker, caching, update handling                         |
| `build:`   | Vite, TypeScript, Svelte, Prettier, ESLint configs               |
| `deps:`    | Dependency additions or updates                                  |
| `ci:`      | GitHub Actions workflows                                         |
| `test:`    | Automated tests and fixtures                                     |
| `docs:`    | README, guides, AGENTS, security, notices                        |
| `logo:`    | Brand mark, favicon, manifest icons                              |
| `release:` | Version bumps and changelogs                                     |

## Non-negotiable rules

- Keep all practice processing and storage strictly on the user's device. No tracking, analytics, ads, accounts, or CDN runtime assets.
- Do not add dependencies without verifying license compatibility, bundle impact, and necessity.
- Keep `src/core/` free of Svelte, DOM, and browser storage imports.
- Update relevant tests and docs alongside behavioral changes.
