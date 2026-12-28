# Changelog

## 0.3.0 (2026-12-28)

- `toBlockNoteSignal()` now accepts an Angular signal or a getter that returns
  the active BlockNote store. Controls can stay mounted when the editor changes.
  The first read after a switch uses the new store's current state. If the
  extension is missing, the signal returns `undefined`. Passing a store
  directly still creates a fixed subscription.
- Adds an editor-switching example to the UI guide and explains how to keep
  popups, link edits, and uploads tied to the correct document.
- Clarifies how to add editor controls from a UI package or build them with
  Angular components.

## 0.2.0 (2026-12-21)

- Builds the package with Angular 22.3.2. Angular upgrades verify the declared
  minimum of Angular 22.0.0 in a clean consumer.

## 0.1.12 (2026-12-20)

- **Breaking change.** The Angular peer range is `^22.0.0` for both
  `@angular/core` and `@angular/common`. Version `0.1.11` was the last release
  to declare `>=22.0.0` without an upper bound.
- Uses Angular 22.0.0 for partial compilation and verifies the packed adapter
  with the minimum and latest stable Angular 22 versions.

## 0.1.11 (2026-12-20)

- **Breaking change.** Requires BlockNote core `>=0.58.0 <0.59.0`. Applications
  on BlockNote 0.57.x need to upgrade BlockNote core to use this adapter release.

## 0.1.10 (2026-12-16)

- Updates the README to show how to build editor controls with Angular
  components or install an existing UI implementation.
- Updates the npm package description to highlight the editor host, signals,
  and custom Angular renderers.

## 0.1.9 (2026-12-06)

- Fixes release verification by waiting for the npm distribution tag and
  tarball to appear in the registry metadata pnpm uses before running consumer
  checks.
- Runs npm consumer verification in a separate CI job so a failed check can
  be retried after publication without publishing the version again.

## 0.1.8 (2026-12-06)

- Adds an Angular UI guide with a working Bold button example and guidance
  for building formatting toolbars, slash menus, block side menus, table
  handles, and controls for links, files, and emoji using BlockNote APIs.
  The guide ships with the npm package.
- Clarifies in the README and package description that editor controls come
  from a separate UI implementation, and links to the Taiga UI integration
  from the README.

## 0.1.7 (2026-12-06)

- **Breaking change.** Update these imports from `@r-zubkov/ngx-blocknote` to
  `@blocknote/core`.
  - Replace `NgxBlockNoteEditor` with `BlockNoteEditor`.
  - Replace `NgxBlockNoteEditorOptions` with `BlockNoteEditorOptions`.
  - Import `PartialBlock` under the same name.

## 0.1.6 (2026-12-05)

- Exports `NgxBlockNoteEditor`, `NgxBlockNoteEditorOptions`, and `PartialBlock`
  from the package root alongside `NgxBlockNoteComponent`. The editor and types
  retain BlockNote's schema inference.
- Updates the quick start and usage examples to create editors through
  `NgxBlockNoteEditor`.

## 0.1.5 (2026-12-05)

- Verifies that Angular views are released after repeated removal of custom
  text styles and editor unmounts.
- Fixes an invalid TypeScript project reference in the repository.
- Publishes the verified npm tarball to GitHub Packages and creates the GitHub
  release from the changelog.

## 0.1.4 (2026-12-04)

- Adds `block-based` to the npm keywords.

## 0.1.3 (2026-12-04)

- Removes the adapter's RxJS peer dependency. Angular defines the RxJS
  requirement for the application.
- Lists the Angular and BlockNote peer ranges in the README compatibility table.
- Adds npm search keywords for Angular and BlockNote editor integrations.

## 0.1.2 (2026-12-04)

- Supports Angular 22+ with zoneless change detection.
- Clarifies the quick start, compatibility requirements, and local tarball
  installation in the README.
- Adds usage examples for saving and restoring a document and rendering a single
  custom block. Adds dedicated sections for each renderer type.

## 0.1.1 (2026-12-04)

- Lowers the minimum Angular version to 22.0.0 and removes the upper bound
  from the Angular peer dependency range.

## 0.1.0 (2026-12-04)

- First stable release of the zoneless Angular 22 adapter. Mount a caller-owned
  BlockNote editor and connect typed content, selection, and focus events and
  extension store signals to Angular.
- Render custom blocks, inline content, text styles, and frames with standalone
  Angular components. Use the editor in browser apps and on hydrated SSR routes.
- Requires Angular `>=22.3.0 <23.0.0`, BlockNote core `>=0.57.0 <0.58.0`, and
  RxJS `^7.4.0`. To upgrade from `0.1.0-next.1`, install the `latest` version.
  Existing imports, editor setup, and documents carry over without migration.

## 0.1.0-next.1 (2026-12-04)

- Switched GitHub Actions releases to npm Trusted Publishing (OIDC).
- Added a wait for the release tag before testing the exact version from npm.

## 0.1.0-next.0 (2026-12-04)

- Added a standalone zoneless Angular 22 host for caller-owned BlockNote editors, with typed editor events and store signals.
- Added Angular renderers for custom blocks, inline content, styles, and frames.
- Added server rendering and hydration support, with verified examples for default and custom schemas.
