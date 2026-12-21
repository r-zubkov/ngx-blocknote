# Development log

Record significant completed work newest first. Keep recent entries specific,
including the outcome and a commit or CI reference when it helps. As entries
accumulate, group older work by release or milestone.

## December 2026

- Aligned all workspace Angular packages at 22.3.2. CI and releases check the
  packed library on the workspace version. Angular updates use
  `pnpm pack:check --min-angular` to verify the declared peer minimum.
- Set the Angular peer range to `^22.0.0` and switched partial compilation to
  Angular 22.0.0. The packed consumer uses one tarball to check the minimum and
  latest supported Angular 22 releases, including peer resolution, AOT builds,
  editing, and hydration. The workspace CLI remains on 22.3.0.
- Updated development and the baseline consumer to BlockNote 0.58.0 and set
  the peer range to `>=0.58.0 <0.59.0`. Updated browser test assertions for
  BlockNote's read-only role and live status announcements.
- Set the Angular peer minimum to 22.0.0. Development and the baseline and
  packed consumers use the same Angular 22.3 versions.
- Consolidated the initial development notes into repository guidance,
  architecture, maintenance procedures, and this log. Dependency updates are
  requested in Codex, with publication dispatched by the maintainer. Markdown
  formatting, local links, and workflow validation passed.
- Published `0.1.0-next.1` through npm Trusted Publishing. GitHub Actions run
  `47333251683` passed the registry consumer check after the `next` tag
  resolved to the expected version.

## Initial adapter

- Built the zoneless Angular 22 editor host with typed events, scoped editor
  injection, and store signals.
- Added synchronous Angular renderers for custom blocks, inline content,
  styles, and frames, including HTML serialization and lifecycle cleanup.
- Established package-root type fixtures, SSR and hydration checks, Chromium
  integration tests, and a packed Angular consumer with cross-browser smoke tests.
