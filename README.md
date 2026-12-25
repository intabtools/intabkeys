# InTab Keys

Free, open-source, privacy-first typing and programming practice that runs entirely on your device.

- **Organization:** InTab Tools
- **Website:** https://keys.intabtools.in
- **License:** MIT

## Status

Currently at **Phase 3 (Text Practice)**. The project scaffold, InTab Tools design tokens, teal keyboard brand mark, responsive shell, framework-independent typing engine, local English text workspace, CI workflow, and security headers are in place. Code practice, persistent history, and offline caching are planned for later phases; see [docs/roadmap.md](docs/roadmap.md).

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

- [Engineering instructions](AGENTS.md)
- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Design system](docs/design-system.md)
- [Roadmap & status](docs/roadmap.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

## Privacy

InTab Keys has no user accounts, backend processing, analytics, telemetry, ads, or CDN runtime assets. All typing practice runs locally in your browser. Standard static file requests are handled by the web host when loading the site.
