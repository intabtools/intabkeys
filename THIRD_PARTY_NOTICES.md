# Third-Party Notices

InTab Keys is licensed under the [MIT License](LICENSE). Third-party packages, fonts, and content assets remain governed by their respective licenses.

## Runtime and tooling packages

All packages in `package.json` are either development/build tooling or bundled directly into static output by Vite (no runtime CDN requests).

| Package                                                                        | License      | Purpose                                  |
| ------------------------------------------------------------------------------ | ------------ | ---------------------------------------- |
| `highlight.js`                                                                 | BSD-3-Clause | Local, lazy-loaded syntax highlighting   |
| `svelte`                                                                       | MIT          | UI framework (Svelte 5 runes)            |
| `@sveltejs/vite-plugin-svelte`                                                 | MIT          | Vite integration for Svelte              |
| `vite`                                                                         | MIT          | Build tool and dev server                |
| `typescript`                                                                   | Apache-2.0   | Strict static typing                     |
| `svelte-check`                                                                 | MIT          | Svelte template and script type checking |
| `@lucide/svelte`                                                               | ISC          | UI icons                                 |
| `vitest`                                                                       | MIT          | Unit and integration test runner         |
| `@playwright/test`                                                             | Apache-2.0   | Browser E2E and accessibility testing    |
| `eslint`, `@eslint/js`, `eslint-plugin-svelte`, `typescript-eslint`, `globals` | MIT          | Linting                                  |
| `prettier`, `prettier-plugin-svelte`                                           | MIT          | Formatting                               |
| `@types/node`                                                                  | MIT          | Node.js TypeScript definitions           |

## Fonts and assets

- **Phase 1–3 fonts:** System UI and monospace font stacks only. No external font requests or bundled font binaries are included yet.
- **Brand mark (`public/icons/favicon.svg`, `src/shared/components/BrandMark.svelte`):** Original SVG created for InTab Keys under the MIT License.
- **English text content (`src/content/text/en/`):**
  - `words.ts`, `symbols.ts`, `ENGLISH_SENTENCES`, `ENGLISH_PARAGRAPHS`, `ENGLISH_EXAM_PASSAGES`, and `en-q-09`: Original content created for InTab Keys under the MIT License.
  - `ENGLISH_QUOTES` (`en-q-01` through `en-q-08`): Historical public-domain quotations attributed in-source (Aristotle, Aesop, Henry David Thoreau, Benjamin Franklin, Marie Curie, Marcus Aurelius, Seneca, Ada Lovelace).
- **Code exercise library (`src/content/code/`):** All 180 curated exercises across 18 languages (`c`, `cpp`, `python`, `javascript`, `typescript`, `java`, `csharp`, `rust`, `go`, `kotlin`, `swift`, `php`, `ruby`, `sql`, `bash`, `html`, `css`, `json`), including deeper modules in `deepModules.ts` and procedural templates in `generator.ts`, are original content created for InTab Keys under the MIT License.

Verify exact transitive package licenses before release in Phase 7.
