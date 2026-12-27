# Development log

Record significant completed work newest first. Keep recent entries specific,
including the outcome and a commit or CI reference when it helps. As entries
accumulate, group older work by release or milestone.

## Reactive API for 0.3.0

- Added a getter overload to `toBlockNoteSignal`. Reads select the current
  store's state immediately. An Angular effect moves the subscription and
  releases it on destruction. A missing store yields `undefined`.
- Verified A → B → A with a mounted toolbar and equal initial values.
  The store tests cover listener counts, missing stores and equality.
  Formatting, lint, type checks, `pnpm test` and all 11 Chromium end-to-end
  tests passed.
- `pnpm pack:check` built the documentation examples and passed four Chromium
  tests and one WebKit test. Firefox crashed on tab creation in both runs.
  A standalone Playwright launch reproduced the crash on an empty page.
  The Firefox check remains open.

## Performance baseline for 0.2.0

On December 27, 2026, two production runs used Angular 22.3.2, BlockNote
0.58.0 and headless Chromium 159.0.8154.6 on Windows with an Intel Core
i5-13400F and 16 GB of RAM. Each run discarded one warm-up round, then
rotated the order of the four cases across seven rounds. Each case used
seven fresh documents and 140 keystrokes per run.

| case | median mount (ms), runs 1 / 2 | p95 typing (ms), runs 1 / 2 |
| --- | ---: | ---: |
| Direct mount, standard paragraphs | 30.2 / 29.3 | 33.1 / 33.0 |
| Angular host, standard paragraphs | 29.3 / 30.3 | 32.9 / 33.1 |
| Angular host, custom DOM blocks | 29.8 / 30.4 | 33.0 / 33.0 |
| Angular host, custom Angular blocks | 40.7 / 40.0 | 33.0 / 32.9 |

The [fixture](../tests/render-spike/src/benchmark-fixture.ts) prepares the
editor before timing. Each document contains 500 lines from `Paragraph 1`
through `Paragraph 500`. Both custom renderers use the same markup.
The [benchmark](../tests/render-spike/benchmark.spec.ts) starts at the
mount button click or the `keydown` timestamp for an `x` appended to the
first paragraph. It checks the DOM in a requestAnimationFrame callback
and stops at the next callback, allowing a paint in between. The times
include frame scheduling. The host difference changed sign across runs.
Angular blocks took about 10 ms longer to mount than DOM blocks in both runs.

Run these commands in order from the repository root.

```sh
pnpm exec ng build render-spike --configuration production
pnpm exec playwright test --config tests/render-spike/benchmark.config.ts --project=chromium
```

## December 2026

- Verified the 0.2.0 editor swap behavior with a mounted formatting toolbar.
  During A → B → A, the injected editor followed the host. While B was active,
  only A's formatting store updated the fixed signal. The browser test sets
  the extension stores directly. Formatting, lint, type checks, unit tests,
  the clean consumer and all 11 Chromium end-to-end tests passed.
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
