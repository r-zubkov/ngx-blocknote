# Repository rules

## Scope

- The only active deliverable is `ngx-blocknote`.
- It is an Angular adapter for the external, framework-agnostic
  `@blocknote/core`; do not fork or copy the engine.
- Taiga UI, Angular Material, React, and other concrete UI integrations are not
  part of the current workspace or release.
- Future package notes do not authorize implementation. They may eventually
  live in other repositories.

## Required workflow

- Write and maintain `AGENTS.md` and every Markdown file under
  `.codex-context/` in English. This includes plans, rules, task descriptions,
  status notes, ADR references, and completion evidence.
- Do not introduce non-English text into these Codex context files. User-facing
  documentation outside this context may follow its own language requirements.

1. Read `.codex-context/DEVELOPMENT_PLAN.md`.
2. Select one unblocked task.
3. Add `Status: IN PROGRESS — YYYY-MM-DD` to that task when work begins.
4. Keep the change limited to the selected task.
5. Run the task's verification and relevant root checks.
6. Mark `- [x]` only after all acceptance criteria pass; record commands and
   results under `Completion evidence`.

If implementation changes an accepted architectural decision, update the plan
in the same change.

## Architecture boundaries

- Depend on public `@blocknote/core` APIs and public extension stores.
- Never depend on `@blocknote/react`, React, React DOM, or `@tiptap/react`.
- Do not add Taiga UI or Angular Material dependencies to the adapter.
- Isolate any unavoidable upstream-internal compatibility shim in one internal
  module, pin the supported BlockNote version, and add a regression test.
- Keep the editor state editor-owned. Initial content belongs to editor creation
  options; updates use the BlockNote editor API instead of two-way document
  binding.

## Angular conventions

- Target Angular 22 in zoneless mode across the library, tests, and examples.
  Do not add Zone.js, NgZone wrappers, zone-based support, or compatibility
  paths for Angular versions below 22.
- Use strict TypeScript and preserve `BlockNoteEditor` schema generics through
  public APIs. Do not expose `any` to simplify public typing.
- Prefer standalone components/directives, signals for synchronous state,
  explicit cleanup with `DestroyRef`, and `ChangeDetectionStrategy.OnPush`.
- Keep high-frequency editor, selection, pointer, resize, and layout work in
  BlockNote. Notify Angular through signals or public outputs only for
  consumer-visible changes.
- Never access `window`, `document`, DOM constructors, `matchMedia`, or layout
  APIs during server rendering or at module evaluation time.
- An editor supplied to a component is caller-owned. Mount/unmount it, but do
  not destroy or replace its ownership implicitly.
- On editor input changes: unsubscribe old listeners, unmount the exact old
  instance, then bind and mount the new one. Old events must not leak through.
- Every subscription, dynamically created Angular view, observer, portal, and
  overlay must have deterministic, idempotent teardown.

## Angular custom renderers

- Use public Angular programmatic rendering APIs and a caller-provided injection
  environment.
- ProseMirror node views can require synchronous DOM. Prove the rendering model
  in the `RENDER-001` spike before freezing public factories.
- Typed contexts must cover block/inline/style data, editor, update callbacks,
  content DOM, render mode, and teardown without forcing normal consumers to
  use ProseMirror internals.
- Test insertion, updates, deletion, remounting, serialization, failed render,
  layout blocks, frames, and cleanup.

## Package rules

- Publish in Angular Package Format with partial compilation and ESM output.
- Angular, `@blocknote/core`, and RxJS supplied by a consumer belong in peer
  dependencies and dev dependencies where applicable. Do not add Yjs peers or
  tests until the adapter itself exposes Yjs-specific behavior.
- Export supported symbols only through `public-api.ts`; never deep-import
  another package's `src` tree.
- Do not widen peer ranges without clean-consumer CI at both range boundaries.
- Declare real CSS side effects and keep TypeScript entry points tree-shakeable.
- A releasable artifact must pass tarball inspection and installation in a clean
  Angular consumer. The resulting dependency tree must not contain React.

## Dependency updates

- Dependency automation may open PRs and maintain the lockfile; it must not
  publish packages or auto-merge `@blocknote/core` minor updates, Angular major
  updates, or build-toolchain majors.
- A patch inside the supported BlockNote minor must pass typecheck/build, the
  critical Chromium path, SSR/hydration, and packed-consumer checks.
- A new BlockNote minor requires changelog/export/type review plus renderer and
  serialization compatibility checks before the peer range changes.
- An Angular major requires APF build, public type fixtures, dynamic-renderer,
  SSR/hydration, and packed-consumer checks.
- Never make an update pass by weakening tests or widening peers. Keep the old
  range and open a compatibility task instead.
- Record accepted versions in the support matrix and changelog. Follow the
  recurring workflow in the maintenance section of `DEVELOPMENT_PLAN.md`.

## Testing and documentation

- Keep the suite intentionally small. Test adapter-owned behavior and risky
  framework boundaries; do not duplicate `@blocknote/core`'s own tests.
- Required browser tests: mount/unmount/editor swap, deterministic cleanup, and
  Angular dynamic renderer/contentDOM lifecycle.
- Required type fixtures: package-root imports plus default and one custom
  schema. They must catch loss of public generic inference.
- Required server checks: Node import, one SSR render, and one hydration smoke.
- Required release check: install the packed tarball in one clean Angular app
  and perform a basic edit/read-only flow.
- Run the main behavioral suite in Chromium. Firefox and WebKit need only one
  release smoke unless a browser-specific defect is found.
- Add a unit test only when logic has meaningful branches, selection/equality
  behavior, cleanup, or a reproduced regression. Do not test trivial getters,
  Angular wiring, static constants, or upstream BlockNote behavior.
- Avoid broad snapshots and visual tests. Add them only for a concrete visual
  regression that cannot be asserted behaviorally.
- Yjs gets one deterministic two-editor smoke only if collaboration is included
  in the documented supported feature set.
- End-to-end tests use public APIs and observable conditions; no fixed sleeps.
  Fail on unexpected console errors and unhandled rejections.
- Demo code imports only public package entry points and contains no reusable
  library logic.

Workspace tasks `WS-001`–`WS-005` collectively establish these stable commands.
Do not add placeholder scripts that report success without performing their
check:

```text
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
pnpm pack:check
```

Until then, never claim these commands passed; record targeted/manual evidence
accurately.
