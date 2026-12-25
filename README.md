# InTab Keys

Free, open-source, privacy-first typing and programming practice that runs entirely on your device.

- **Organization:** InTab Tools
- **Website:** https://keys.intabtools.in
- **License:** MIT

## Overview

InTab Keys runs entirely in the browser with no backend required. It currently includes:

- A framework-independent typing engine with exact timing, IME and Unicode grapheme handling, and automatic inactivity pause for eligible formats.
- English **Text** practice across timed, word-count, sentence, paragraph, quote, exam, custom text, and Zen formats, with independent `Punctuation`, `Numbers`, `Symbols`, and `Capitalization` modifiers.
- **Code** practice across 18 languages (180 curated exercises covering all 32 printable ASCII punctuation and symbol characters), lazy-loaded local `highlight.js` syntax highlighting, a deterministic 5-family procedural generator, Mixed mode, Symbols drills, and repetition prevention.
- Light and dark themes following the device color scheme by default, with a session-scoped manual toggle.

Persistent local history, settings storage, and offline service-worker caching are not yet implemented.

## Requirements

- Node.js `>=22.12.0` (Node 22 LTS matches CI)
- npm

## Development

```bash
npm ci
npm run dev
```

## Verification commands

```bash
npm run format:check
npm run lint
npm run check
npm test
npm run build
npm run test:e2e
```

## Documentation

- [Architecture and typing engine](docs/architecture.md)
- [Scoring definitions](docs/scoring.md)
- [Design system](docs/design-system.md)
- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Privacy

InTab Keys has no user accounts, backend processing, analytics, telemetry, ads, or CDN runtime assets. All typing practice runs locally in your browser. Standard static file requests are handled by the web host when loading the site.
