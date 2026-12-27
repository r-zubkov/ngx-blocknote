# Product roadmap

Keep the Angular adapter small. The caller owns the editor, BlockNote owns
the document, and Angular manages the host and custom views. Keep controls
in UI packages. Extend the public API only when a real application exposes
an Angular integration problem that existing APIs make hard to solve.

Milestone versions are tentative. Use the
[readiness checklist](#production-readiness-for-100) to decide when to
release `1.0.0`. Cover behavior changes with focused tests and document
public API changes in the [usage guide](../docs/usage.md). Record which
checks passed, failed or remain unverified.

## Next steps

- [x] Verify the behavior of 0.2.0 with a [mounted toolbar](../tests/render-spike/editor-host.spec.ts)
  during A → B → A. While B is active, `injectBlockNoteEditor()` returns B
  and [toBlockNoteSignal](../src/to-block-note-signal.ts) still responds to
  A's formatting store. The [store tests](../tests/browser/store-signal.spec.ts)
  verify cleanup on injector destruction.
- [x] Record the [0.2.0 baseline](DEVELOPMENT_LOG.md#performance-baseline-for-020)
  for 500 blocks. Compare DOM and Angular blocks in the same host and
  standard paragraphs with and without the host.
- [x] Add opt-in store switching and verify the subscription lifecycle in
  [the 0.3.0 milestone](#030--reactive-api).
- [ ] Try the new overload with the Taiga UI toolbar and evaluate selectors.

## Before 1.0.0

### 0.3.0 • Reactive API

- [x] Preserve `toBlockNoteSignal(store, options)` for a fixed store. Pass a
  getter to follow a changing store. Test A → B → A while the toolbar
  stays mounted. Even when A and B have equal selected values, only the
  active store may drive subsequent updates.
- [x] Extend the [store tests](../tests/browser/store-signal.spec.ts). Read the
  new value without waiting for a store event. Count one subscription per
  helper on the active store and zero on the previous one. A missing extension
  must clear stale state. Destroying the injector must release all subscriptions
  owned by the helper.
- [ ] Validate switching with the Taiga UI toolbar. Try typed selectors for the
  [Bold button](../docs/ui-implementation.md#connect-a-bold-button) and
  current block if they simplify the controls. Verify that unrelated events
  skip recomputation.

### 0.4.0 • Performance and reliability

- Compare production builds with the same document, hardware, browser and
  BlockNote version. Record timing boundaries, warm-up, sample count, median
  mount time and p95 typing latency. Repeat slower runs to distinguish a
  regression from normal variation. If BlockNote changes, rerun the comparison
  with and without the host.
- Repeatedly switch editors, destroy hosts and remount them. Verify that view
  and subscription counts return to baseline after teardown. Investigate
  sustained memory growth.
- Test typing, selection, copy/paste and undo/redo in Angular blocks across
  Chromium, Firefox and WebKit. Check the [Playwright filters](../tests/packed-consumer.playwright.config.ts)
  and confirm the tests ran in each engine. Verify keyboard navigation,
  focus and accessible names on the editable element.
- Review dependencies on BlockNote internals, starting with the
  [style renderer](../src/block-note-style-mark.ts). Cover unavoidable
  dependencies with regression tests.

### 0.5.0 • Angular Forms

- Implement an optional `ControlValueAccessor` for `[formControl]` and
  `formControlName`. Document and test which value wins when the form and
  editor differ on initial binding or an editor swap. A late event from A
  must never overwrite B.
- Define how `null`, reset and an empty paragraph map to document values.
  Test validation and custom schemas. Verify that `setValue`, `patchValue`
  and `reset` update the editor without invoking the registered change
  callback or marking the form dirty. With default settings, one user edit
  must produce one form update.
- Define when moving focus to a toolbar marks the control touched. Verify
  that disabling the form prevents edits and re-enabling it respects
  `[editable]`.
- Test the same tarball in two [clean consumers](../tests/run-clean-consumer.ts).
  Exercise both bindings with Forms. Without `@angular/forms`, verify root
  imports, types, SSR and the browser quick start. If keeping Forms
  optional requires substantial packaging or lifecycle changes, publish an
  application example and revisit the directive in `1.1.0`.

## Production readiness for 1.0.0

- [ ] Compare public exports and custom schema inference with the previous
      release. Document migration from 0.x, breaking changes and how dropping
      support for an Angular or BlockNote version affects adapter versioning.
- [ ] Pass the [repository checks](../AGENTS.md#verification). Verify the
      [supported peer versions](MAINTENANCE.md#verification), Node import,
      SSR and all shipped integrations in a clean consumer.
- [ ] Reload mixed BlockNote JSON in a fresh editor with the same schema.
      Verify content, nesting, custom properties and styles. Confirm that
      hydration mounts the editor once.
- [ ] Validate the quick start and try the candidate in an app using
      [ngx-blocknote-taiga-ui](https://github.com/r-zubkov/ngx-blocknote-taiga-ui).
      Edit A, switch to B, edit B and return to A. Check both documents and
      confirm the toolbar reflects and controls only the active editor.
- [ ] Review prerelease feedback and compare performance with the baseline.
      Record the browser scenarios tested, any gaps and known limitations.

Block release for failed required checks, data loss, edits reaching the wrong
document, stale subscriptions or reproducible leaks in supported workflows.
Fix critical defects even if broader testing of that area is planned for later.

Record the results in the [development log](DEVELOPMENT_LOG.md) and follow
the [release process](MAINTENANCE.md#prepare-an-npm-release).

## After 1.0.0

Choose follow-up work based on user feedback and measurements.

- Evaluate Signal Forms and additional reactive helpers against real use cases.
- Stress-test 1,000–5,000 blocks, dense inline content and bulk paste.
  Profile memory, bundle size and tree-shaking before optimizing.
- Expand coverage for clipboard operations across custom blocks, drag and
  drop, mobile keyboards and IME composition.
- Add recipes for autosave, document switching and unsaved changes.
  Cover uploads, localization and collaboration as demand grows.
