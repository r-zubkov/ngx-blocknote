# Product roadmap

The plan starts from `0.2.0`. Milestones are tentative. Use the
[1.0 review](#production-readiness-for-100) to decide when to release.
Track completed work in the [development log](DEVELOPMENT_LOG.md) and follow the
[release process](MAINTENANCE.md#prepare-an-npm-release) for publication.

The goal for `1.0.0` is a stable Angular adapter that applications can depend
on within a documented support range. The caller owns the editor, BlockNote
owns the document, and Angular owns the host and custom views.

## What to do first

1. Keep a projected toolbar mounted while its host switches editors. Capture
   the distinction between the editor signal, which follows the host, and
   [toBlockNoteSignal](../src/to-block-note-signal.ts), which subscribes to
   the supplied store for the injector's lifetime. Preserve that contract.
2. Record a small baseline on `0.2.0` before changing the signal or rendering
   code. Measure mount and typing in a 500-block document. Compare equivalent
   custom DOM and Angular blocks in the same Angular host. Use standard blocks
   with and without the host to measure host overhead separately.

The existing tests cover host swaps, store cleanup on destruction, hydration,
and isolation of the app shell during typing. They do not establish typing
latency on large documents. No renderer bottleneck has been established.

## Proposed milestones

### 0.3.0 • Reactive editor controls

- [ ] **High.** Offer an opt-in way to follow a changing store. Test A → B → A,
      a missing extension, switching between stores with equal selected values,
      and final cleanup. After each switch, read the current value without waiting
      for another store event. Verify one subscription per helper on the active
      store and none left by that helper on the previous store.
- [ ] **Medium.** Prototype a typed selector for editor state derived from
      content, selection or focus events. Try it in the Bold example and a
      current-block indicator. Check that unrelated events skip recomputation.
- [ ] **Low.** Check whether upstream lifecycle callbacks suffice for restoring
      focus and selection after mounting. Add host outputs only for uncovered cases.

### 0.4.0 • Angular Forms

- [ ] **High.** Prototype an optional `ControlValueAccessor` directive.
      First test the same tarball in two clean consumers. Without `@angular/forms`,
      verify package-root types, Node import, SSR and the browser quick start.
      With Forms, verify `[formControl]` and `formControlName`. Review the
      [packed file and export assertions](../tests/run-clean-consumer.ts) before
      choosing how to expose the integration. If isolation proves impractical,
      document an application-level example and defer the public directive.
- [ ] Define the document value for custom schemas, null, reset and an empty
      paragraph. Test `setValue`, `patchValue`, validation and undo history.
      Programmatic writes must not echo back as user edits or mark the form dirty.
- [ ] Define how disabled interacts with `[editable]` and when moving focus
      to a toolbar counts as touched. Document which value wins on initial binding
      and on editor swaps. Verify a late event from A cannot overwrite B and
      one user edit produces one form update with the default update strategy.
- [ ] **Exploratory.** Evaluate Signal Forms with the same scenarios before
      committing to an additional API.

### 0.5.0 • Performance and resource use

- [ ] **High.** Extend the baseline into a repeatable production-build benchmark.
      Use the same content, browser, hardware and engine version for both variants.
      Record warm-up, sample counts, median mount time and p95 typing latency.
      Define the start and end events. Label frame-based estimates explicitly.
- [ ] Compare 100, 500 and 1,000 standard, custom and mixed blocks. Stress
      5,000 standard or mixed blocks and dense inline content separately.
      Include single-block edits, bulk paste and HTML export.
- [ ] Check attached views, subscriptions and retained memory after 100 swaps
      and mount/unmount cycles. Investigate sustained growth. Confirm view counts
      return to baseline after teardown.
- [ ] **Medium.** Compare bundle sizes for core alone, the minimal adapter,
      custom renderers and Forms. Check that unused integrations can be removed
      by tree-shaking.

Set regression budgets from measured results. Preserve synchronous content DOM
creation when investigating `attachView` or `detectChanges` costs.

### 0.6.0 • Application integration

- [ ] **High.** Audit keyboard navigation and focus, accessible names,
      descriptions and validation errors on the actual editable element. Document
      supported BlockNote options and test two editors on one page.
- [ ] **Medium.** Extend [packed browser coverage](../tests/packed-consumer.playwright.config.ts).
      Firefox and WebKit currently run only `@basic-edit`. Prioritize typing,
      selection and undo/redo inside an Angular block in all three engines.
      Check clipboard and drag and drop across custom block boundaries. Record
      manual checks for mobile keyboards and IME composition where needed.
- [ ] **Medium.** Add recipes for debounced autosave, async loading, switching
      documents, unsaved changes, multiple editors and form validation. Follow up
      with uploads, localization, collaboration and lazy loading as needed.
- [ ] **Optional.** Link the maintainer's hosted
      [ngx-blocknote-taiga-ui](https://github.com/r-zubkov/ngx-blocknote-taiga-ui)
      demo from the README once a public URL is available. Keep the demo there.

## Production readiness for 1.0.0

Applications can evaluate a pinned 0.x release against their own workflows.
For a general production recommendation, review the following evidence for
the release candidate and record the results in the development log.

- [ ] Review public exports and preserve custom schema inference in the
      clean consumer. Document migration from 0.x, deprecations and how dropping
      a previously supported Angular or BlockNote version affects adapter versioning.
- [ ] Pass the [repository checks](../AGENTS.md#verification), including
      Chromium E2E and the packed consumer. Verify the declared peer boundaries
      using the [maintenance guide](MAINTENANCE.md#verification).
- [ ] Save and reload a mixed document as BlockNote JSON with the same schema.
      Verify content, custom properties, nesting and styles. Edit A, switch to B,
      edit B, then return to A. Check both documents, listener cleanup and view
      counts after teardown. Verify SSR shell hydration mounts only once.
- [ ] Record which browsers and scenarios were exercised, including keyboard
      editing and focus. Review prerelease feedback. Resolve known data loss,
      stale subscriptions, reproducible leaks and other release blockers in
      supported flows.
- [ ] Repeat the baseline scenarios on the candidate. Record dependency
      changes and rerun the core comparison if the engine changed. Investigate
      regressions and document known limitations. Validate the quick start
      and any shipped integrations in a consumer app.

Forms, additional signal helpers, a hosted demo, the full stress-test matrix
and server rendering of editor content can ship independently of 1.0.
Keep static document publishing separate from interactive editor hydration.
Leave concrete controls, persistence, uploads and collaboration backends to
consumers. Revisit virtualization only if measurements show a need.
