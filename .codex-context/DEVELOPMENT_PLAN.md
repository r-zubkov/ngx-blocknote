# `ngx-blocknote` Development Plan

Status: active working plan

Research date: 2026-11-23

Upstream baseline: `@blocknote/core@0.57.0`, BlockNote commit
`75595c3702959a80e1d8e421411b96132ca29957`.

## 1. Goal and Scope

This repository produces one package only:

```text
@blocknote/core
        ↓
@r-zubkov/ngx-blocknote
```

`@blocknote/core` is already framework-agnostic. It creates a
`BlockNoteEditor`, mounts through `editor.mount(element)`, unmounts through
`editor.unmount()`, and exposes editor events and extension stores. Therefore,
we do not port or fork the engine. We implement the Angular layer:

- Angular editor lifecycle integration;
- typed inputs, outputs, and signals;
- Angular renderers for custom blocks, inline content, and styles;
- SSR-safe behavior;
- Angular Package Format packaging;
- critical tests, compile-checked usage examples, and a release pipeline.

Taiga UI and Angular Material are outside this plan. Possible separate packages
are documented only in `FUTURE_PACKAGES.md`.

Primary research sources:

- [BlockNote Vanilla JS API](https://www.blocknotejs.org/docs/getting-started/vanilla-js)
- [`@blocknote/core` v0.57.0](https://github.com/TypeCellOS/BlockNote/tree/v0.57.0/packages/core)
- [`@blocknote/react` v0.57.0](https://github.com/TypeCellOS/BlockNote/tree/v0.57.0/packages/react)
- [BlockNote v0.57.0 release](https://github.com/TypeCellOS/BlockNote/releases/tag/v0.57.0)
- [Angular library guide](https://angular.dev/tools/libraries/creating-libraries)
- [Angular Package Format](https://angular.dev/tools/libraries/angular-package-format)

## 2. Accepted Decisions

1. `@blocknote/core` is an external peer dependency, not a fork.
2. The development baseline is pinned to `@blocknote/core@0.57.0`. The declared
   `0.57.x` peer range is tested against `0.57.0` and the latest available patch.
   A different minor requires a separate compatibility review.
3. The toolchain is `pnpm` plus the official Angular workspace, without Nx.
4. The repository root is the single publishable `@r-zubkov/ngx-blocknote` library.
   Consumer and end-to-end fixtures live under `tests/` when required; no demo
   application or nested package directory is part of the product structure.
5. Public Angular components are standalone; state adapters use signals.
6. The caller creates and owns the `BlockNoteEditor`. The host owns mounting,
   unmounting, and subscriptions, but it never destroys a caller-owned instance.
7. There is no full-document two-way binding; document state remains
   editor-owned.
8. The package is safe to import and render during SSR, while the interactive
   editor mounts only in a browser.
9. The package uses ESM and APF partial compilation; a React runtime dependency
   is forbidden.
10. The npm package name is `@r-zubkov/ngx-blocknote`.
11. Yjs-specific APIs and a dedicated collaboration support matrix are outside
    the first release. Add them only when adapter-owned Yjs behavior exists.
12. A dependency bot may open update PRs, but it may not automatically widen
    peer ranges, accept BlockNote minors or Angular majors, or publish npm
    releases.
13. The library and fixtures target Angular 22 zoneless. Zone-based Angular and
    Angular versions below 22 are outside the supported scope.
14. The manual `release.yml` workflow publishes through npm Trusted Publishing.
    Stable versions use `latest`, and `-next.N` prereleases use `next`.

## 3. Task Status Rules

- `- [ ]` means the task is incomplete.
- When work begins, add `Status: IN PROGRESS — YYYY-MM-DD`.
- Mark `- [x]` only after all acceptance criteria pass.
- Record actual commands, tests, and results under `Completion evidence`.
- A blocked task keeps an empty checkbox and states the blocking reason.

## 4. Definition of Done

Apply the relevant conditions to each task:

1. The architectural boundaries in `RULES.md` are respected.
2. Public schema generics remain intact.
3. The minimum critical check required by `RULES.md` is present; upstream tests
   and trivial wiring are not duplicated.
4. Cleanup, SSR, change-detection, and accessibility implications are checked.
5. Relevant package lint, typecheck, test, and build commands pass.
6. Public APIs are documented and exercised by compile-checked consumer
   examples.
7. Package, API, and dependency changes are verified through a packed clean
   consumer.
8. `Completion evidence` is recorded in the task.

## 5. Development Stages

### Stage 0 — Decisions and Compatibility

- [x] **RES-001 — Research the repository and upstream**
  - Result: confirmed that the Angular wrapper, not the core engine, is being
    ported; recorded BlockNote `0.57.0`, ESM-only packaging, and the main React
    reference APIs.
  - Completion evidence: research completed on 2026-11-23; findings are
    recorded in sections 1–2.

- [x] **GOV-001 — Approve the package name**
  - Dependencies: none; blocks the manifest and publishing.
  - Work: choose the package name and check its registry availability.
  - Acceptance: the exact name is recorded in the plan or ADR. The manifest is
    created later in `WS-001`.
  - Verification: `npm view @r-zubkov/ngx-blocknote name version --json`.
  - Completion evidence: on 2026-11-23, the user approved the unscoped package
    name `ngx-blocknote`; `npm view ngx-blocknote name version --json` returned
    `E404 Not Found`, confirming that no package currently exists under that
    name. On 2026-12-04 the user approved `@r-zubkov/ngx-blocknote` instead;
    the scoped registry lookup also returned `E404`. npm authentication is
    intentionally deferred until publishing.

- [x] **GOV-002 — Define the support matrix**
  - Dependencies: `RES-001`.
  - Work: select build/minimum/maximum versions for Angular, Node, TypeScript,
    and RxJS; record BlockNote `0.57.0` plus the latest `0.57.x`.
  - Acceptance: the matrix and future CI jobs are unambiguously described in an
    ADR. The jobs themselves are implemented in `WS-004` after the workspace
    exists.
  - Verification: compare peer metadata with official compatibility tables.
  - Completion evidence: accepted `ADR-001-SUPPORT-MATRIX.md` on 2026-11-23
    and revised it after the user selected the latest stable Angular line. The
    matrix supports Angular `>=22.3.0 <23.0.0`, officially compatible Node.js
    releases, Angular-controlled TypeScript `6.0.x`, RxJS `^7.4.0`, and
    `@blocknote/core >=0.57.0 <0.58.0`. The ADR defines minimum, development,
    maximum, and future CI boundary jobs. Verification reviewed Angular's
    official compatibility table and npm metadata; `@blocknote/core@0.57.0`
    was both the minimum and latest published `0.57.x` on 2026-11-23.

- [x] **GOV-003 — Establish licensing and attribution**
  - Dependencies: `RES-001`.
  - Work: confirm MPL-2.0, add NOTICE, document the upstream reference, and
    define file-level attribution rules for any adapted upstream code.
  - Acceptance: LICENSE/NOTICE and file-level attribution rules are prepared.
    Tarball inclusion is verified later in `WS-005`.
  - Verification: legal checklist and file-content review.
  - Completion evidence: on 2026-11-23, confirmed that the root `LICENSE` is
    the MPL-2.0 text, added a root `NOTICE` identifying BlockNote `0.57.0` and
    commit `75595c3702959a80e1d8e421411b96132ca29957`, and documented
    file-level rules in `.codex-context/ATTRIBUTION.md`. Tarball inclusion
    remains assigned to `WS-005`.

- [x] **GOV-004 — Approve the public Angular API draft**
  - Dependencies: `GOV-002`.
  - Work: choose names for the host component, event payloads, editor/store
    helpers, renderer contexts, and custom-spec factories.
  - Acceptance: host/events/signals APIs are unambiguous; renderer APIs remain
    provisional until `RENDER-001`; compile examples require no public casts to
    `any`.
  - Verification: API ADR and TypeScript sketches. Real fixtures are created
    after `WS-001`.
  - Completion evidence: accepted `ADR-002-PUBLIC-API-DRAFT.md` on 2026-11-23.
    It fixes `NgxBlockNoteComponent`/`ngx-blocknote`, required editor and
    optional editable inputs, typed content/selection/focus outputs,
    `toBlockNoteSignal`, and `injectBlockNoteEditor`. TypeScript sketches retain
    BSchema/ISchema/SSchema without `any`. Renderer factory names and contexts
    are recorded but their DOM/view signatures remain explicitly provisional
    until `RENDER-001`.

- [x] **GOV-005 — Require Angular 22 zoneless**
  - Dependencies: `GOV-002`.
  - Acceptance: the library and fixtures use Angular 22 zoneless, the
    workspace and packed consumer install without Zone.js, and the support
    policy explicitly excludes earlier Angular versions and zone-based mode.
  - Verification: frozen install, quality checks, Chromium, and pack check.
  - Completion evidence: completed on 2026-11-23. Removed the NgZone wrappers,
    Zone.js fixture import, and installed Zone.js dependency. ESLint rejects
    direct imports of Zone.js, NgZone, and provideZoneChangeDetection in
    library code and fixtures. In-memory lint probes verified all three.
    `corepack pnpm install --frozen-lockfile`, `corepack pnpm format:check`,
    `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`,
    `corepack pnpm e2e --project=chromium`, and `corepack pnpm pack:check`
    passed. All three Chromium scenarios ran in the default zoneless mode.
    `corepack pnpm why zone.js` found no workspace dependency, and the packed
    clean consumer dependency check confirmed Zone.js was absent.

### Stage 1 — Workspace and Quality Gates

- [x] **WS-001 — Create the Angular workspace**
  - Dependencies: `GOV-001`, `GOV-002`.
  - Work: configure `pnpm`, a strict Angular workspace with the publishable
    library at the repository root, lockfile, and engines.
  - Acceptance: clean frozen install, typecheck, and build work; no nested
    package, demo, Taiga, or Material project exists. Remaining root commands
    are added by `WS-002`–`WS-005`, without empty placeholder scripts.
  - Verification: `pnpm install --frozen-lockfile`, `pnpm typecheck`,
    `pnpm build`.
  - Completion evidence: on 2026-11-23, corrected the workspace to a single
    root package with `src/public-api.ts`; no `apps/`, `packages/`, nested
    package, or demo exists. The local toolchain is Angular framework/CLI/build
    `22.3.0`, TypeScript `6.0.3`, RxJS `7.8.2`, and exact
    `@blocknote/core@0.57.0`. The workspace uses the Angular 22
    `@angular/build:library` builder. With sandbox-local Corepack state,
    `corepack pnpm install --frozen-lockfile`, `corepack pnpm typecheck`, and
    `corepack pnpm build` passed. The production build emitted APF partial
    compilation to `dist/ngx-blocknote`. Dependency and source scans found no
    React, Taiga UI, or Angular Material imports.

- [x] **RENDER-001 — Run an early synchronous Angular rendering spike**
  - Dependencies: `WS-001`, the draft from `GOV-004`.
  - Work: in a non-public prototype, verify programmatic component creation,
    synchronous ProseMirror DOM, contentDOM, teardown, external HTML, and whether
    `editor.elementRenderer` is required.
  - Acceptance: insert/update/remove works in one browser test; the renderer
    architecture is decided before publishing the API; every upstream-internal
    access is listed.
  - Verification: one focused Chromium prototype test and a short ADR.
  - Completion evidence: completed on 2026-11-23. The non-public fixture under
    `tests/render-spike/` creates a standalone Angular component synchronously
    through public `createComponent`, returns live `dom` and `contentDOM`,
    updates the same component instance, destroys live and external-snapshot
    views exactly once, and confirms that `editor.elementRenderer` remains
    `null`. The focused `pnpm spike:render` Chromium scenario passed with one
    insert/update/external-HTML/remove lifecycle and no browser errors.
    `ADR-003-SYNCHRONOUS-ANGULAR-RENDERING.md` records the architecture and
    lists upstream access (none; only a negative assertion against the public
    React-oriented `elementRenderer` field). `pnpm install --frozen-lockfile`,
    `pnpm typecheck`, and `pnpm build` also passed. A forbidden-dependency scan
    found no React, Tiptap React, Taiga UI, or Angular Material imports.

- [x] **WS-002 — Configure formatting, linting, and typechecking**
  - Dependencies: `WS-001`.
  - Work: configure a formatter, Angular/template ESLint, strict compiler flags,
    and forbidden imports for React and UI libraries.
  - Acceptance: root commands work; lint rejects React/UI imports and public
    deep imports. Separate negative fixtures are unnecessary.
  - Verification: root quality commands and one intentionally forbidden import
    while validating the rule.
  - Completion evidence: on 2026-11-23, configured Prettier and ESLint for
    TypeScript and inline/external Angular templates. The root typecheck
    checks the library, browser spike, and Playwright files without emitting
    output, with strict Angular template checks and unchecked index access
    enabled. Using workspace-local Corepack state, `corepack pnpm install
    --frozen-lockfile`, `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, and `corepack pnpm build` passed. The existing
    `corepack pnpm spike:render` passed (one Chromium test). In-memory ESLint
    probes rejected React and UI imports, package internals, and fixture
    imports that bypass the library entry point. Public entry points passed
    and malformed bindings triggered lint in both template modes.

- [x] **WS-003 — Configure minimal test infrastructure**
  - Dependencies: `WS-001`, `WS-002`.
  - Work: configure the Vitest/browser harness, Chromium Playwright, one SSR
    fixture, and one clean-consumer fixture. Firefox/WebKit are release smokes,
    not copies of the full suite.
  - Acceptance: one infrastructure smoke per layer passes; there are no fixed
    sleeps; console errors and unhandled rejections fail tests.
  - Verification: `pnpm test`, `pnpm e2e --project=chromium`.
  - Completion evidence: completed on 2026-11-23 using Node.js 24.20.0 and
    pnpm 10.34.9 via Corepack. After `pnpm exec playwright install chromium`,
    both browser runners can use the same Chromium installation. `pnpm test`
    passed one Vitest browser smoke and two Node smokes. The Node checks
    installed the fresh APF build in a temporary Angular consumer, typechecked
    its package-root import, imported it without a DOM, and rendered Angular
    HTML on the server. Tarball installation remains part of `WS-005`.
    `pnpm e2e --project=chromium` passed the existing renderer lifecycle
    scenario through the shared browser error fixture, with no fixed sleeps.
    Temporary negative probes confirmed that both browser runners failed on a
    console error and an unhandled rejection. The probes were removed after
    verification. `pnpm install --frozen-lockfile`, `pnpm format:check`,
    `pnpm lint`, `pnpm typecheck`, and `pnpm build` also passed.

- [x] **WS-004 — Configure CI**
  - Dependencies: `WS-002`, `WS-003`.
  - Work: run frozen install, lint, typecheck, build, focused tests, and a
    Chromium smoke. Add only critical boundary jobs: minimum/maximum Angular
    from the ADR and BlockNote `0.57.0`/latest `0.57.x`.
  - Acceptance: the pipeline works from a clean checkout without local path
    hacks; the `GOV-002` matrix actually runs. The pack job is added in
    `WS-005`.
  - Verification: successful CI run.
  - Completion evidence (2026-11-23): `actionlint` 1.7.12
    validated `.github/workflows/ci.yml`. On Windows with Node.js 24.20.0 and
    pnpm 10.34.9, frozen install, format, lint, typecheck, `pnpm test`,
    `pnpm test:consumer --min-rxjs`, and `pnpm e2e --project=chromium`
    passed. `pnpm test` built the APF library and passed one browser smoke
    and two Node/SSR smokes. A fresh source copy on Node.js 22.22.3 passed
    `pnpm install --frozen-lockfile`, `pnpm build`, and
    `pnpm test:consumer --latest`, including the package-root typecheck and
    both Node/SSR smokes. The latest-range fixture resolved Angular 22.3.0,
    BlockNote 0.57.0, RxJS 7.8.2, and TypeScript 6.0.3. GitHub Actions passed
    on commit `74ccd9e2e23262b9c3824a2e373fcd11dd62631d`: `Baseline checks`
    completed successfully in 1 minute and `Latest supported consumer`
    completed successfully in 35 seconds.

- [x] **WS-005 — Configure package and release tooling**
  - Dependencies: `WS-004`, `GOV-001`, `GOV-003`.
  - Work: configure changelog/versioning, a prerelease channel, tarball
    inspection, and installation of the tarball in a clean Angular app.
  - Acceptance: the artifact contains only required APF/ESM files,
    LICENSE/NOTICE, and no workspace protocol or React dependency.
  - Verification: `pnpm pack:check`.
  - Completion evidence: completed locally on 2026-11-23 with Node.js
    24.20.0 and pnpm 10.34.9 via Corepack. `pnpm pack:check` built the
    production APF library, confirmed the tarball contained exactly the FESM
    bundle, type declarations, package manifest, LICENSE, NOTICE, and
    CHANGELOG, and installed it in the clean Angular fixture. The installed
    manifest had no workspace protocol references and the production
    dependency tree had no React packages. The fixture passed its package-root
    typecheck, Node import, and Angular SSR smoke. Frozen install, format,
    lint, typecheck, `pnpm test`, and `pnpm e2e --project=chromium` passed.
    The CI baseline job now runs `pnpm pack:check`. `actionlint` validated
    the workflow locally. [RELEASING.md](RELEASING.md) records versioning and
    the `next` channel. The first candidate is `0.1.0-next.0`, and registry
    publication remains assigned to `REL-001`.

### Stage 2 — Minimal Angular Adapter

- [x] **CORE-001 — Package the library and define the public entry point**
  - Dependencies: `WS-003`, `GOV-004`, `RENDER-001`.
  - Work: configure peer/dev dependencies, the APF entry point, assets, and
    `sideEffects`.
  - Acceptance: the package root imports in a consumer; no React/UI dependency
    is present.
  - Verification: build, dependency scan, and type fixture.
  - Completion evidence: completed on 2026-11-23. The existing peer/dev
    configuration, APF builder, and package assets met the task requirements.
    `pnpm pack:check` built the production APF artifact and verified the root
    ESM and declaration exports, peer names, and `sideEffects: false` in the
    installed manifest. The packed consumer passed its package-root TypeScript
    check, Node import, and SSR smoke. Its production dependency tree contained
    no React, Taiga UI, Angular Material, or Angular CDK packages. The entry
    point remains empty until the adapter exports are implemented. With
    Corepack, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`,
    and `pnpm e2e --project=chromium` also passed.

- [x] **CORE-002 — Implement the editor host component**
  - Dependencies: `CORE-001`.
  - Work: create a standalone component with a required editor input and a
    dedicated mount element; mount after browser DOM exists and unmount on
    destroy.
  - Acceptance: exactly one mount occurs; destroy removes DOM/listeners; the
    caller-owned editor can be mounted again.
  - Verification: one browser lifecycle test with a real editor.
  - Completion evidence: completed on 2026-11-23. The standalone
    `NgxBlockNoteComponent` is exported from the package root and has a
    required, schema-generic editor input. Its browser render callback mounts
    into a dedicated element outside the Angular zone. Teardown calls the same
    editor's `unmount()` outside the zone and preserves caller ownership.
    `corepack pnpm e2e --project=chromium` passed both scenarios. The host
    scenario binds a custom-schema editor and verifies one mount and one
    unmount per host, DOM removal, and reuse of the same editor.
    `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, `corepack pnpm build`, `corepack pnpm test`,
    and `corepack pnpm pack:check` passed. The clean Angular consumer
    typechecked the installed package using bundler resolution and loaded the
    exported component in Node with Angular's JIT compiler. The tarball
    contains the FESM source map emitted for the component and passed the
    production dependency scan.

- [x] **CORE-003 — Support editor swapping and editable state**
  - Dependencies: `CORE-002`.
  - Work: atomically unbind/unmount old → bind/mount new; implement a reactive
    editable input.
  - Acceptance: old events do not leak; passing the same instance repeatedly
    does not cause an unnecessary remount; focus/tabindex remain correct.
  - Verification: one browser scenario covering swap → editable toggle →
    destroy.
  - Completion evidence: completed on 2026-11-23. The browser render effect
    synchronizes the caller-owned editor and optional `editable` input outside
    the Angular zone. The host unmounts the previous instance before mounting
    a replacement and unmounts the active instance on destroy. The host uses
    public BlockNote APIs and restores the existing tabindex and focus if an
    editable toggle removes the tabindex.
    `corepack pnpm e2e --project=chromium` passed all three scenarios. The new
    scenario verifies swap order, isolation from updates to the old editor,
    repeated use of the same instance, editable and read-only keyboard
    behavior, omitted editable state, and exact teardown.
    `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, `corepack pnpm test`, and
    `corepack pnpm pack:check` passed, including the APF builds, clean-consumer
    typecheck, Node import, and SSR smokes.

- [x] **CORE-004 — Add typed outputs**
  - Dependencies: `CORE-003`.
  - Work: expose only useful consumer events: change with `getChanges`, selection
    change, and focus change. Do not add Angular outputs that duplicate normal
    component lifecycle without a real use case.
  - Acceptance: BSchema/ISchema/SSchema remain intact; every listener is cleaned
    up; callbacks do not trigger unnecessary application-wide change detection.
  - Verification: one type fixture and one integration scenario with cleanup
    assertions.
  - Completion evidence: completed on 2026-11-23. The host forwards public
    BlockNote content, selection, and content-area focus events through Angular
    outputs without forcing change detection. It preserves the lazy
    `getChanges` callback and unsubscribes before unmounting on replacement
    or destruction. The clean-consumer type fixture checks package-root
    payload types for default and custom schemas and preserves the typing of
    `getChanges`. `corepack pnpm e2e --project=chromium` passed all four
    scenarios, including event delivery and teardown before unmount.
    `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, `corepack pnpm test`, and
    `corepack pnpm pack:check` passed, including the APF builds, packed
    consumer typecheck, Node import, and SSR smoke.

- [x] **CORE-005 — Implement the Store → Signal adapter**
  - Dependencies: `CORE-001`.
  - Work: implement only a generic adapter with initial state, selector,
    equality function, and cleanup. Add feature-specific helpers later only for
    real use cases.
  - Acceptance: unrelated updates do not recompute the consumer when an equality
    callback is supplied; the safe default is `Object.is`. Do not invent complex
    shallow semantics for Map/Set/Date.
  - Verification: compact selector/equality/cleanup unit test.
  - Completion evidence: completed on 2026-11-24. The package root exports
    `toBlockNoteSignal`, which reads the public BlockNote 0.57 store's `state`
    and `currentVal` notifications, applies a typed selector, and unsubscribes
    through `DestroyRef`. ADR-002 records the public store shape. Chromium
    unit tests with a real BlockNote `Store` verified synchronous initial
    selection, suppression of recomputation for equal values, `Object.is`
    behavior for `NaN` and signed zero, and teardown. `corepack pnpm
    format:check`, `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack
    pnpm test`, `corepack pnpm e2e --project=chromium`, and `corepack pnpm
    pack:check` passed. The test and pack commands built the library, and the
    packed clean consumer typechecked the inferred `Signal<number>` from a
    package-root import and passed its Node import and SSR smoke tests.

- [x] **CORE-006 — Add a scoped editor context**
  - Dependencies: `CORE-002`, `GOV-004`.
  - Work: create a provider/injection helper for the nearest editor and the
    environment required by custom renderers.
  - Acceptance: nested editors do not share contexts; using the helper outside a
    host produces a clear error; custom schemas stay typed.
  - Verification: one nested-host test and a custom-schema compile fixture.
  - Completion evidence: completed on 2026-11-24. The package root exports
    `injectBlockNoteEditor`, which returns the nearest host's editor input
    signal. Each host provides its own internal context with its
    `EnvironmentInjector` and projects Angular children outside the BlockNote
    mount element. `corepack pnpm e2e --project=chromium` passed all five
    scenarios, including nested host isolation across an outer editor swap.
    `corepack pnpm test` passed four browser tests, including the missing-host
    error, built the library, and passed the clean consumer checks.
    `corepack pnpm pack:check` built the production APF package and verified
    its default and custom schema types, Node import, and Angular SSR in the
    packed consumer. `corepack pnpm format:check`, `corepack pnpm lint`, and
    `corepack pnpm typecheck` also passed.

- [x] **CORE-007 — Add styles, assets, and SSR behavior**
  - Dependencies: `CORE-002`.
  - Work: document core CSS/font imports, add structural classes, browser guards,
    a server placeholder, and hydration-safe mounting.
  - Acceptance: Node import and Angular SSR do not touch the DOM; hydration
    creates one editor; no global CSS reset is introduced.
  - Verification: Node import plus one SSR/hydration smoke; CSS presence is
    checked by pack-check.
  - Completion evidence: completed on 2026-11-24. The host renders an empty
    mount element on the server and mounts the caller-owned editor in a
    browser-only render effect. The README documents the structural classes and
    consumer imports for the upstream CSS and Inter fonts. The adapter ships no
    global stylesheet. `corepack pnpm e2e --project=chromium` passed all six
    scenarios. The hydration smoke verified reuse of the server mount element,
    exactly one editor mount, and a read-only toggle without remounting.
    `corepack pnpm test` passed four browser tests, built the APF library, and
    passed three clean-consumer smoke tests. `corepack pnpm pack:check` passed
    and verified README inclusion, Node import without a browser DOM, Angular
    SSR of the installed host, and resolution of the upstream stylesheet and
    font files in the packed consumer. `corepack pnpm install --frozen-lockfile`,
    `corepack pnpm format:check`, `corepack pnpm lint`, and
    `corepack pnpm typecheck` passed.

- [x] **CORE-008 — Complete the adapter MVP**
  - Dependencies: `CORE-003`–`CORE-007`.
  - Work: add create/edit/read-only/events flows to the packed clean-consumer
    fixture and add the README quick start.
  - Acceptance: the consumer uses only `@blocknote/core` and
    `@r-zubkov/ngx-blocknote`; basic editing e2e passes; React is absent.
  - Verification: `pnpm pack:check` and Chromium MVP e2e.
  - Completion evidence: completed on 2026-11-24. The README quick start
    demonstrates editor creation, document change events, and the editable
    input. `corepack pnpm pack:check` installed the production APF tarball in
    a clean Angular 22 consumer and built the TypeScript and CSS examples
    from the packed README. The Chromium scenario verified initial content,
    keyboard editing, the change payload, and the read-only round trip.
    The production dependency scan found no React or Zone.js. Package-root
    type checks, Node import, Angular SSR, and asset checks also passed.
    `corepack pnpm e2e --project=chromium` passed all six existing scenarios.
    `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, and `corepack pnpm test` passed.

**Milestone M1:** a usable headless Angular adapter without Angular custom
component schemas.

### Stage 3 — Angular Custom Renderers

- [x] **RENDER-002 — Implement the shared Angular view renderer**
  - Dependencies: `RENDER-001`, `CORE-006`.
  - Work: implement typed inputs/context, environment injector, host/content
    elements, change detection, and idempotent error-safe destroy.
  - Acceptance: synchronous mounting works outside the template tree; every view
    is destroyed exactly once.
  - Verification: one lifecycle scenario with a repeated-create leak counter.
  - Completion evidence: completed on 2026-11-24. The internal renderer uses
    the caller's `EnvironmentInjector` to create a component on a supplied
    host, set typed inputs, and run synchronous change detection. It returns
    an optional `contentDOM` descendant and supports in-place updates and
    idempotent teardown. One Chromium browser test verified five repeat
    cycles, detached DOM retention, rendering without a content slot, and
    cleanup after initial change-detection failure or invalid `contentDOM`.
    The Angular application view count returned to baseline and all eight
    created components were destroyed exactly once. `corepack pnpm
    format:check`, `corepack pnpm lint`, `corepack pnpm typecheck`,
    `corepack pnpm test`, `corepack pnpm e2e --project=chromium`, and
    `corepack pnpm pack:check` passed. The test and pack checks built the
    APF library and verified Node import, Angular SSR, and the packed quick
    start in a clean consumer.

- [x] **RENDER-003 — Implement `createAngularBlockSpec`**
  - Dependencies: `RENDER-002`.
  - Work: implement config generics, component rendering, updateBlock,
    contentDOM, parsing, and external HTML fallback.
  - Acceptance: the block inserts, updates, copies, serializes, and deletes
    without orphaned views.
  - Verification: one typed browser scenario covering editable content and
    teardown; test `none` compactly in the same suite.
  - Completion evidence: completed on 2026-11-24. The package root exports
    `createAngularBlockSpec` and its context and options types. The factory
    reuses the synchronous Angular renderer for live blocks and HTML snapshots,
    supports typed props/content updates, and forwards the optional HTML parser.
    `corepack pnpm e2e --project=chromium` passed all six scenarios. The custom
    block scenario verified insertion from parsed content, keyboard editing,
    in-place props updates, both clipboard HTML formats, full HTML round-trip,
    external HTML fallback and override, and cleanup of inline and `none`
    blocks and snapshot views. `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm pack:check`
    passed. The packed consumer checked inferred custom block and editor types,
    Node import, SSR, and the Chromium quick start.

- [x] **RENDER-004 — Implement `createAngularInlineContentSpec`**
  - Dependencies: `RENDER-002`.
  - Work: implement `none/plain/styled`, the update callback, node/getPos
    context, contentDOM, and external HTML.
  - Acceptance: cursor, selection, and styles work at inline-content boundaries;
    cleanup is correct.
  - Verification: one parameterized browser test for the three content modes and
    one HTML round-trip.
  - Completion evidence: completed on 2026-11-24. The package root exports
    `createAngularInlineContentSpec` and its typed context and options. The
    factory renders all three content modes, exposes the live node and position,
    and supports HTML snapshots and custom parse/export hooks.
    `corepack pnpm e2e --project=chromium` passed all seven scenarios. The
    inline scenario verified cursor and selection at the boundaries, input
    and styled text, replacement after the editable node changed length, full
    and lossy HTML round-trips, and cleanup of live and snapshot views.
    `corepack pnpm format:check`, `corepack pnpm lint`, `corepack pnpm
    typecheck`, `corepack pnpm test`, and `corepack pnpm pack:check` passed.
    The packed consumer verified custom schema and style inference, Node
    import, Angular SSR, and the Chromium quick start.

- [x] **RENDER-005 — Implement `createAngularStyleSpec`**
  - Dependencies: `RENDER-002`.
  - Work: implement boolean/string props, mark view, parsing, contentDOM, and
    external HTML.
  - Acceptance: the style applies/removes, survives paste/serialization, and
    does not break selection.
  - Verification: one apply/remove/round-trip browser scenario.
  - Completion evidence: completed on 2026-11-24. The package root exports
    `createAngularStyleSpec` and its typed context and options. The factory
    uses the shared synchronous Angular renderer, supplies a stable text
    slot, and supports custom parsing and external HTML. ADR-002 records
    the internal mark compatibility code for BlockNote `0.57.0`.
    `corepack pnpm e2e --project=chromium` passed all eight scenarios,
    including boolean and string style application and removal, selection
    preservation, clipboard paste through a custom parser, full and lossy
    HTML round-trips, and view cleanup on mark removal and host remount.
    `corepack pnpm format:check`, `corepack pnpm lint`, `corepack pnpm
    typecheck`, `corepack pnpm test`, and `corepack pnpm pack:check`
    passed. The packed consumer verified package-root style and editor
    types, Node import, SSR, and the Chromium quick start.

- [x] **RENDER-006 — Support layout blocks and frames**
  - Dependencies: `RENDER-003`.
  - Work: implement `layoutOnly`, children slot, frame root, `renderFrame`, and
    BlockNote `0.57` editable-region semantics.
  - Acceptance: nested children edit/move correctly; attributes and cleanup are
    correct.
  - Verification: one focused nested layout/frame browser scenario.
  - Completion evidence: completed on 2026-11-26. The factory uses BlockNote's
    public `renderFrame` hook for layout-only blocks and optional frames around
    regular blocks. Angular renders the frame and BlockNote manages the slot.
    `corepack pnpm e2e --project=chromium` passed all nine scenarios. The frame
    scenario verified nested editing and reordering, layout identity and props
    on the frame root, inherited read-only state, full HTML round-trip, lossy
    HTML export, and zero surviving Angular views after export, unmount, and
    deletion. `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, `corepack pnpm test`, and
    `corepack pnpm pack:check` passed. The packed consumer verified package-root
    types, Node import, Angular SSR, and basic editing in Chromium.

- [x] **RENDER-007 — Complete the custom-schema milestone**
  - Dependencies: `RENDER-003`–`RENDER-006`.
  - Work: add alert/mention/style/layout examples to the README and packed
    consumer fixtures, plus packed-consumer type tests.
  - Acceptance: the custom schema is fully typed without public `any`; SSR is
    safe; route teardown leaves no views.
  - Verification: pack fixture compile, Chromium e2e, and leak assertion.
  - Completion evidence: completed on 2026-11-29. `corepack pnpm pack:check`
    installed the production tarball in a clean Angular 22 consumer and
    compiled the custom schema directly from the packed README. Type
    assertions verified the alert props, layout content, mention props,
    style value, and schema-specific host event. The prerendered route
    contained an empty editor mount. Both packed Chromium scenarios passed.
    The custom schema reused the server mount during hydration, rendered all
    four custom views, and returned from five attached Angular views to the
    one-view baseline after each of two route exits. `corepack pnpm
    e2e --project=chromium` passed all nine workspace scenarios.
    `corepack pnpm format:check`, `corepack pnpm lint`,
    `corepack pnpm typecheck`, and `corepack pnpm test` passed.

**Milestone M2:** the complete Angular adapter with framework-native custom
schemas.

### Stage 4 — Stabilization

- [x] **QA-001 — Complete the adapter parity matrix**
  - Dependencies: `CORE-008`, `RENDER-007`.
  - Work: cover mount/remount, basic editing, outputs, editable/read-only,
    custom schemas, SSR/hydration, and route teardown. Do not duplicate core
    tests for history, clipboard, or document operations.
  - Acceptance: every adapter-scope row has a passing test or an explicit
    upstream limitation; UI-only capabilities are marked out of scope.
  - Verification: compact Chromium critical-path suite and a list of excluded
    upstream/UI behavior.

  | Adapter capability | Verification |
  | --- | --- |
  | Mount, unmount, remount, and editor ownership | [Editor host e2e](../tests/render-spike/editor-host.spec.ts) removes and restores the host with the same caller-owned editor and checks mount and unmount counts. |
  | Editor swap and scoped editor context | [Editor host e2e](../tests/render-spike/editor-host.spec.ts) checks the old editor unmounts before the new one mounts and that nested consumers keep their nearest editor. |
  | Basic editing and editable/read-only state | [Packed quick start e2e](../tests/packed-consumer.spec.ts) edits by keyboard, verifies read-only rejects typing, and restores editability. [Editor host e2e](../tests/render-spike/editor-host.spec.ts) checks the input changes without remounting and preserves keyboard access. |
  | Default BlockNote schema | [Editor host e2e](../tests/render-spike/editor-host.spec.ts) renders every default block in one mixed document and verifies its preservation across unmount and remount. |
  | Content, selection, and focus outputs | [Editor host e2e](../tests/render-spike/editor-host.spec.ts) checks payloads and listener cleanup on swap and teardown. The [packed type fixture](../tests/clean-consumer/event-types.ts) checks package-root event types. |
  | Store-to-signal conversion | [Chromium unit tests](../tests/browser/store-signal.spec.ts) check selection, equality, and unsubscribe on destroy. |
  | Angular custom block, inline content, style, and frame renderers | The [block](../tests/render-spike/render-spike.spec.ts), [inline content](../tests/render-spike/inline-content.spec.ts), [style](../tests/render-spike/style.spec.ts), and [frame](../tests/render-spike/frame.spec.ts) scenarios exercise live rendering, editing, HTML round-trips, and teardown. The [renderer lifecycle test](../src/angular-view-renderer.spec.ts) covers failed renders. The [packed schema type fixture](../tests/clean-consumer/packed-app/custom-schema-types.ts) checks public inference. |
  | Node import, SSR, styles, and hydration | [Installed consumer smoke tests](../tests/clean-consumer/smoke.test.ts) check DOM-free import, server rendering, and asset resolution. [Editor host e2e](../tests/render-spike/editor-host.spec.ts) and [packed custom schema e2e](../tests/packed-consumer.spec.ts) check that hydration reuses the server mount. |
  | Route teardown | [Packed custom schema e2e](../tests/packed-consumer.spec.ts) checks that the editor DOM disappears and the attached Angular view count returns to baseline on each of two route exits. |

  Upstream coverage remains with BlockNote for history, clipboard handling,
  document operations, and collaboration. Adapter clipboard and serialization
  checks cover the Angular custom-renderer boundary. UI capabilities such as
  toolbars, menus, side controls, and concrete UI library integrations are out
  of scope.

  - Completion evidence: completed on 2026-11-29. The existing suite covered
    every adapter row above. `corepack pnpm e2e --project=chromium` passed all
    nine workspace scenarios. `corepack pnpm pack:check` built the production
    tarball, installed it in a clean Angular 22 consumer, and passed the type
    fixtures, all three Node smoke checks, and both packed Chromium scenarios.
    The attached view count returned from five to the one-view baseline on
    both route exits. `corepack pnpm test` passed all five Chromium tests,
    built the library, and passed all three clean-consumer smoke tests.
    `corepack pnpm format:check`, `corepack pnpm lint`, and
    `corepack pnpm typecheck` passed. The packed installation emitted peer
    warnings for the Angular build tool's transitive WASM parser dependencies.

- [x] **QA-002 — Run the performance and leak audit**
  - Dependencies: `QA-001`.
  - Work: check the two main risks: repeated route navigation does not leak, and
    typing does not trigger application-wide change detection on every
    transaction.
  - Acceptance: resources do not grow monotonically; typing does not trigger
    application-wide change detection on every transaction; budgets are
    recorded.
  - Verification: one repeated-navigation scenario and one change-detection
    counter.
  - Budgets: 10 editor route exits with zero editor mounts and exactly one
    attached Angular view after each exit. Six separately observed key edits
    with zero additional checks of the eager application shell.
  - Completion evidence: completed on 2026-11-29.
    `corepack pnpm pack:check` passed the production build, clean-consumer
    type fixtures, three Node smoke checks, and all three packed Chromium
    scenarios. The view count was five on the editor route and returned to
    one after every exit. The shell check counter advanced on an
    Angular-handled click and stayed flat through all six edits. The eager
    shell detects checks outside the editor while allowing targeted renderer
    updates. `corepack pnpm e2e --project=chromium` passed all nine scenarios.
    `corepack pnpm test` passed five Chromium tests and three Node smoke
    checks. `corepack pnpm format:check`, `corepack pnpm lint`, and
    `corepack pnpm typecheck` passed. The packed install emitted the existing
    transitive WASM parser peer warnings from `@angular/build`.

- [x] **QA-003 — Verify the browser and SSR matrix**
  - Dependencies: `QA-001`, `CORE-007`.
  - Work: run the main suite in Chromium; run one basic-edit smoke in Firefox and
    WebKit; run the SSR/hydration smoke.
  - Acceptance: critical flows pass or have a documented upstream limitation or
    workaround.
  - Verification: minimal release Playwright matrix.
  - Completion evidence: completed on 2026-11-29. `corepack pnpm e2e
    --project=chromium` passed all nine workspace scenarios, including hydration.
    `corepack pnpm pack:check` built and installed the production tarball,
    compiled the consumer fixtures, and passed all three Node smoke checks and
    all five packed Playwright scenarios. The quick start verified editing,
    change events, and read-only mode in Chromium, Firefox, and WebKit. The
    Chromium custom-schema scenario verified server mount reuse during
    hydration and view cleanup on route exit. Firefox initially failed to
    launch a tab process in the restricted Windows runner and reproduced the
    failure with an empty page. The successful local packed run used
    `MOZ_DISABLE_CONTENT_SANDBOX=1` for that invocation only. The baseline CI
    workflow installs all three browsers and runs the matrix with default
    Firefox settings. `actionlint` validated the workflow locally.
    `corepack pnpm format:check`, `corepack pnpm lint`, `corepack pnpm typecheck`,
    and `corepack pnpm test` passed. The packed install emitted existing
    transitive WASM parser peer warnings from `@angular/build`.

- [x] **QA-004 — Verify mounting with every default BlockNote block**
  - Dependencies: `QA-001`.
  - Work: add one mixed-document browser scenario using the default schema.
  - Acceptance: every default block renders in document order, the host DOM
    is removed on unmount, and the same editor preserves the full document
    and renders it again on remount.
  - Verification: `pnpm e2e --project=chromium`, `pnpm format:check`,
    `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
  - Completion evidence: completed on 2026-11-30. `corepack pnpm e2e
    --project=chromium` passed all ten scenarios. The new scenario checked that
    the fixture covers all 14 entries in `defaultBlockSpecs`, verified visible
    blocks in document order before and after remount, and compared the full
    public editor document across both transitions. Media and file blocks use
    their empty placeholders. `corepack pnpm format:check`, `corepack pnpm lint`,
    and `corepack pnpm typecheck` passed. `corepack pnpm test` built the library
    and passed five browser tests and three clean-consumer Node smoke checks.

- [x] **QA-005 — Verify regression coverage on dependency updates**
  - Dependencies: `QA-004`, `WS-005`.
  - Acceptance: a table-cell edit emits a table update and survives remount
    with the other blocks intact. Pull request CI runs the Chromium suite and
    a packed clean consumer on the installed workspace dependency versions.
  - Verification: Chromium e2e, packed consumer, root quality checks, and
    workflow validation.
  - Completion evidence: completed on 2026-11-30. `corepack pnpm e2e
    --project=chromium` passed all ten scenarios, including the table edit,
    `contentChange` payload, and preservation of the full edited document
    through remount. Pull request CI uses a frozen workspace install. The
    packed consumer pins and verifies the versions from that install.
    `corepack pnpm pack:check` verified Angular `22.3.0` and BlockNote `0.57.0`
    in the clean consumer and passed all three Node smoke checks and all five
    Playwright scenarios. Local Firefox used `MOZ_DISABLE_CONTENT_SANDBOX=1`.
    `corepack pnpm test` passed five browser tests and three Node smoke checks.
    `corepack pnpm format:check`, `corepack pnpm lint`, `corepack pnpm typecheck`,
    and `actionlint .github/workflows/ci.yml` passed locally.

- [x] **QA-006 — Remove the redundant browser harness smoke**
  - Dependencies: `QA-001`.
  - Acceptance: adapter tests still run in a real Chromium DOM and the
    Chromium integration suite passes after removing the generic DOM smoke.
  - Verification: `pnpm test` and `pnpm e2e --project=chromium`.
  - Completion evidence: completed on 2026-11-30. `corepack pnpm test`
    ran four adapter tests in headless Chromium, built the library, and
    passed three clean-consumer Node smoke checks. The synchronous renderer
    test still exercises creation, updates, and teardown in the real browser
    DOM. `corepack pnpm e2e --project=chromium` passed all ten scenarios.

### Stage 5 — Documentation and Release

- [x] **DOC-001 — Prepare user documentation**
  - Dependencies: `QA-001`.
  - Work: document installation, ownership, inputs/outputs/signals, custom
    schemas, SSR, and version support.
  - Acceptance: every public feature has a compile-checked runnable example.
  - Verification: snippets compile in the consumer fixture; no separate docs
    test suite is created.
  - Completion evidence: completed on 2026-11-29. The README documents
    supported versions, installation, editor ownership, host inputs and
    outputs, editor context, store signals, custom renderers, and SSR.
    `corepack pnpm pack:check` compiled the quick start, CSS and its type
    declaration, shared hydration config, and custom schema directly from
    the installed tarball's README. All three Node smoke checks and all five
    packed Playwright scenarios passed. The quick start exercised the three
    editor outputs and a live formatting-toolbar store signal in Chromium,
    Firefox, and WebKit. The Chromium custom schema hydrated its prerendered
    mount and released its Angular views on route exit. The Firefox run used
    `MOZ_DISABLE_CONTENT_SANDBOX=1` for the restricted local Windows runner.
    The packed install emitted the existing transitive WASM parser peer
    warnings from `@angular/build`. `corepack pnpm format:check`,
    `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`,
    and `corepack pnpm e2e --project=chromium` passed.

- [x] **REL-001 — Publish the prerelease**
  - Dependencies: `GOV-001`, `GOV-003`, `WS-005`, `QA-001`–`QA-003`, `DOC-001`.
  - Acceptance: npm metadata, provenance/access, README, LICENSE, NOTICE, and
    changelog are correct; the registry artifact works in a clean consumer.
  - Verification: registry install smoke and tag verification.
  - Completion evidence: on 2026-11-30, `corepack pnpm format:check`,
    `corepack pnpm lint`, `corepack pnpm typecheck`, and `corepack pnpm test`
    passed. `corepack pnpm pack:check` inspected the production tarball,
    compiled the clean Angular 22 consumer, and passed three Node checks and
    five Playwright checks across Chromium, Firefox, and WebKit. The local
    Firefox run used `MOZ_DISABLE_CONTENT_SANDBOX=1`.
    `actionlint .github/workflows/prerelease.yml` validated the workflow.
    After shortening the README and moving the API guide to `docs/usage.md`,
    `corepack pnpm pack:check` verified that both files are packaged. It built
    the quick start from the installed README and the editor events, store, and
    hydrated custom schema examples from the installed guide. Three Node
    checks and six Playwright checks passed, including typing into the minimal
    editor. Format, lint, type, and Markdown checks also passed.
    `npm publish --dry-run` accepted the tarball with public access and tag
    `next`. Publication and registry verification were pending. The public
    registry lookup returned `E404`, `npm whoami` returned `ENEEDAUTH`, and
    the unauthenticated GitHub API returned `404` for the configured source
    repository. The workflow still needs to reach the remote and run with
    publish access from a public source repository for provenance.
    On 2026-12-04 the manifest, consumer imports, published examples, and
    prerelease workflow were updated for `@r-zubkov/ngx-blocknote`.
    `corepack pnpm format:check`, `corepack pnpm lint`, `corepack pnpm typecheck`,
    `corepack pnpm test`, and `corepack pnpm e2e --project=chromium` passed.
    `corepack pnpm pack:check` installed the scoped archive in a clean consumer
    and passed three Node checks and six browser checks across Chromium,
    Firefox, and WebKit. The local Firefox run used
    `MOZ_DISABLE_CONTENT_SANDBOX=1`. `actionlint .github/workflows/prerelease.yml`
    passed. `npm pack --dry-run` reported `r-zubkov-ngx-blocknote-0.1.0-next.0.tgz`,
    and `npm publish --dry-run --tag next --access public` accepted that archive.
    The 2026-12-04 public registry check returned only the `0.0.0-stage`
    placeholder under `latest`. The `0.1.0-next.0` version returned HTTP 404,
    and the `next` dist-tag was absent. The local `npm stage list` request
    returned HTTP 401. GitHub Actions run `47328957907` reported successful
    publication and an HTTP 404 from the immediate consumer verification.
    The registry subsequently exposed `0.1.0-next.0` under `next` and `latest`
    with public tarball access and SLSA provenance. The tarball contained the
    README, LICENSE, NOTICE, and all expected files. Its SHA-1 matched the
    public registry metadata. `corepack pnpm test:consumer --registry` passed
    three Node checks and six browser checks across Chromium, Firefox, and
    WebKit. The local Firefox run used `MOZ_DISABLE_CONTENT_SANDBOX=1`.
    The workflow now waits for the expected version under `next` before
    verifying the consumer. `actionlint .github/workflows/prerelease.yml`
    passed, and the wait step resolved the live `0.1.0-next.0` version.
    The published changelog contains the correct version and release notes,
    with the heading still labeled `(unreleased)`. The repository changelog
    records the actual publication date. The immutable tarball still has the
    old heading.
    On 2026-12-04 the shared `release.yml` workflow replaced the prerelease
    workflow and moved authentication to npm Trusted Publishing. Local
    checks confirmed that stable versions select `latest` and `-next.N`
    versions select `next`. The registry wait check handled an old tag for
    both channels and resolved the live `0.1.0-next.0` prerelease. Local npm
    publish dry runs used both selected tags. `actionlint`,
    `corepack pnpm format:check`, `corepack pnpm lint`, and
    `corepack pnpm typecheck` passed. `corepack pnpm pack:check` and
    `corepack pnpm test:consumer --registry` each passed three Node checks
    and six browser checks. The Trusted Publisher connection and a live OIDC
    publish were pending.
    The maintainer then reported saving the Trusted Publisher connection.
    The `0.1.0-next.1` candidate has a dated changelog heading. On 2026-12-04
    `corepack pnpm format:check` and `corepack pnpm pack:check` passed, with
    three Node checks and six browser checks. The npm publish dry run accepted
    the archive on `next` with public access.
    Completed on 2026-12-04. GitHub Actions run `47333251683` published
    `@r-zubkov/ngx-blocknote@0.1.0-next.1` with Trusted Publishing and passed
    the registry consumer check. The `next` tag resolved to `0.1.0-next.1`.
    The registry tarball checksum matched its metadata. The archive contained
    the README, LICENSE, NOTICE, and the dated `0.1.0-next.1` changelog. SLSA
    provenance identified `.github/workflows/release.yml` on `main` and commit
    `42de8c53b31bcef417172381f5d8104fae9389f4`. An independent local
    `corepack pnpm test:consumer --registry` run passed three Node checks and
    six browser checks across Chromium, Firefox, and WebKit. The local Firefox
    run used `MOZ_DISABLE_CONTENT_SANDBOX=1`.

- [ ] **MAINT-001 — Configure the update mechanism**
  - Dependencies: `REL-001`, `WS-004`.
  - Work: configure Renovate/Dependabot for lockfile and dependency PRs; group
    BlockNote patches separately; always leave BlockNote minors and Angular
    majors for manual review; add an upgrade checklist/template.
  - Acceptance: the configuration is valid; update PRs run the existing
    critical CI gates; auto-merge and automatic npm publishing are disabled for
    `@blocknote/core`, Angular, and the build toolchain.
  - Verification: configuration validation and a dry-run/test PR without merge.
  - Completion evidence: —

- [ ] **REL-002 — Publish the first stable release**
  - Dependencies: `REL-001`, `MAINT-001`, and a feedback period.
  - Work: triage feedback, close P0/P1 issues, review the API report, and prepare
    migration notes plus support/deprecation policy.
  - Acceptance: the API is approved; support/parity matrices are published; the
    complete release pipeline passes.
  - Verification: release pipeline and post-publish consumer tests.
  - Completion evidence: —

### Stage 6 — Post-release Maintenance

This section is a permanent operating policy, not a one-time checklist.

#### BlockNote patch within the supported minor

1. The bot opens a PR and updates the lockfile.
2. CI runs typecheck/build, the critical Chromium scenario, SSR/hydration, and
   the packed clean consumer against the minimum and new patch.
3. The PR may be accepted manually after success. Change the peer range only
   when actually required.
4. If checks fail, keep the version outside the supported range and open a
   separate compatibility task.

#### New BlockNote minor

1. Auto-merge is forbidden.
2. Create an `UP-BN-<version>` task linked to the upstream changelog.
3. Review package exports/types, editor lifecycle, events/stores, the synchronous
   renderer prototype, custom block/inline/style behavior, SSR, and the tarball.
4. For breaking changes, add migration notes and release a new adapter version.
5. Widen the peer range only after compatibility CI passes. By default, support
   one validated BlockNote minor line. Support two lines only with a dedicated
   CI matrix and no compatibility shims.

#### New Angular major

1. Create an `UP-NG-<version>` task; auto-merge is forbidden.
2. Verify APF build/partial compilation, public type fixtures, the dynamic
   renderer, SSR/hydration, and the packed consumer.
3. Do not raise the minimum Angular version without a reason. Publish peer-range
   changes and migration notes through a normal versioned release.

#### General update rules

- A security update may be expedited, but critical gates are never skipped.
- A failing update PR never weakens tests or widens the peer range.
- Record every verification result in the support matrix and changelog.
- npm publishing always remains a separate manual or release-pipeline action.

## 7. Immediate Execution Order

1. `GOV-001` — select the npm scope.
2. `GOV-002`–`GOV-004` — support, legal, and API draft.
3. `WS-001` → `RENDER-001` — minimal workspace and early validation of the
   highest technical risk.
4. `WS-002`–`WS-005` — required quality and release gates.
5. `CORE-001`–`CORE-008` — minimal adapter.
6. `RENDER-002`–`RENDER-007` — Angular custom schemas.
7. `QA-*`, `DOC-001`, `REL-001`, `MAINT-001`, `REL-002` — stabilization,
   maintenance setup, and publishing.

Do not start UI-specific packages without a separate explicit user decision.
