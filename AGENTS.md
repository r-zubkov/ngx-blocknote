# ngx-blocknote

## Project scope

- Maintain one package, `@r-zubkov/ngx-blocknote`, an Angular adapter for the
  external `@blocknote/core` engine. Keep toolbars, menus, and concrete UI
  integrations in separate packages that consume the adapter's public API.
- Target Angular 22 zoneless across the library, tests, and examples. Do not add
  Zone.js, NgZone wrappers, or compatibility code for Angular versions below 22.

## Engineering rules

- Use public `@blocknote/core` APIs and extension stores. Do not fork the engine
  or add React dependencies. If an upstream-internal shim is unavoidable, isolate
  it, pin the supported upstream version, and add a regression test.
- Use strict TypeScript and preserve the editor's schema generics through the
  public API. Prefer standalone, OnPush components, signals, and deterministic
  cleanup with `DestroyRef` where applicable.
- The caller owns the editor and BlockNote owns its document state. The adapter
  manages mounting, subscriptions, and Angular views. Keep Node imports and SSR
  safe without browser globals.
- Export supported symbols through `src/public-api.ts`. Preserve ESM and partial
  Angular compilation. Use package-root imports in consumer examples and tests.

## Public documentation

- Keep the README concise and easy to scan. Put detailed explanations and
  extended examples in `docs/` and link to them from the README when useful.
- Keep one row for the current package version in the README compatibility
  table. Use lowercase headers and show the Angular and BlockNote peer ranges
  from `package.json`. Record release-specific support changes in `CHANGELOG.md`.
- Follow the [changelog and release notes rules](.codex-context/MAINTENANCE.md#changelog-and-release-notes)
  when editing `CHANGELOG.md`, writing release notes or drafting PR descriptions.
- Keep `npm install @r-zubkov/ngx-blocknote` as the quick-start install command
  and preserve the link to the optional local build instructions.

## Repository map

- [Roadmap](.codex-context/ROADMAP.md) tracks product priorities, proposed
  milestones, and readiness criteria for 1.0.
- [Architecture](.codex-context/ARCHITECTURE.md) covers the editor host,
  renderer lifecycle, and packaging boundaries.
- [Maintenance](.codex-context/MAINTENANCE.md) covers dependency updates and
  release preparation. [Development log](.codex-context/DEVELOPMENT_LOG.md)
  records significant completed work.
- `src/` contains the adapter. `tests/` contains browser and clean-consumer
  fixtures. [Usage guide](docs/usage.md) documents the public API.

## Verification

Use the Node.js and pnpm versions declared in `package.json`. Check relevant
changes with `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
Use `pnpm e2e --project=chromium` for lifecycle and browser integration changes.
Use `pnpm pack:check` for packaging, peer range, and release changes. Keep tests
focused on adapter behavior and report the checks actually run.

## Maintenance requests

For `Update BlockNote`, `Update Angular`, `Prepare release next`, or
`Prepare stable release` (also `Prepare release release`), follow
[Maintenance](.codex-context/MAINTENANCE.md). Dependency updates start on request.
Codex prepares release candidates and the maintainer publishes from GitHub Actions.

Keep this file and Markdown under `.codex-context/` in English.
