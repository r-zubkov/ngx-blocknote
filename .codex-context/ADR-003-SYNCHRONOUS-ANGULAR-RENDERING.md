# ADR-003: Synchronous Angular rendering for BlockNote node views

Status: accepted by `RENDER-001`

Date: 2026-11-23

## Context

BlockNote custom block implementations must return `dom` and optional
`contentDOM` synchronously from the public `createBlockSpec` render hook.
Angular custom renderers must therefore create a component outside a template
tree without delaying ProseMirror node-view construction. They must also update
in place, release every Angular view exactly once, and produce external HTML
without retaining a live view.

The prototype was isolated under `tests/render-spike/` and did not freeze the
final generic factory signatures. `RENDER-003` migrated the browser fixture to
exercise the package-root block factory.

## Decision

The shared renderer implemented by `RENDER-002` will use this model:

1. The caller supplies an `EnvironmentInjector`. The renderer resolves
   `ApplicationRef` from that injector and calls Angular's public
   `createComponent` with an explicit host element.
2. The renderer attaches the host view, assigns typed context inputs through
   `ComponentRef.setInput`, and calls `detectChanges` synchronously. It then
   returns the host element as `dom` and a dedicated descendant element as
   `contentDOM` when the content mode requires one.
3. A live render keeps only internal `ComponentRef` bookkeeping. Its BlockNote
   `update` hook resolves the current typed block through the public
   `editor.getBlock(block.id)` API, updates component inputs, and runs local
   change detection. ProseMirror's node argument is not exposed to ordinary
   renderer consumers.
4. Teardown is idempotent: detach the host view from `ApplicationRef`, then
   destroy the component. Failed synchronous creation must use the same cleanup
   path.
5. External HTML is a synchronous snapshot. Create and render the Angular
   component, destroy its view immediately, and return the retained DOM plus
   `contentDOM`. The serialized DOM remains usable while Angular resources are
   already released.
6. `BlockNoteEditor.elementRenderer` is not required. It is a React-oriented
   integration point and remains `null` throughout the Angular prototype.

Public contexts will carry typed block data, the typed editor, update callbacks,
render mode, and content-DOM information. `ApplicationRef`, `ComponentRef`, and
ProseMirror node-view types remain internal implementation details.

## Prototype evidence

The focused Chromium scenario uses a real `BlockNoteEditor` and an Angular
standalone component. It proves all of the following in one lifecycle:

- insertion creates the Angular DOM and editable `contentDOM` synchronously;
- a prop update keeps the same component instance and refreshes its input;
- external HTML contains the Angular wrapper and BlockNote-managed inline
  content after the snapshot view has been destroyed;
- removal destroys the live Angular component exactly once;
- no console error or unhandled page error occurs;
- `editor.elementRenderer` stays `null`.

The spike uses public `@blocknote/core` exports and editor methods only. There
is no upstream-internal access, no deep import, no `_tiptapEditor` access, and no
React dependency. The only inspection of the React-oriented public field is the
negative `elementRenderer === null` assertion described above.

## Consequences

Synchronous Angular rendering is viable without React compatibility machinery.
Future renderer factories need a caller-provided Angular injection environment,
but consumers do not need to handle Angular views or ProseMirror internals.
External HTML components cannot remain interactive; they are deliberately
destroyed snapshots. Renderer implementation tests must retain the exact-once
destroy and failed-creation cleanup assertions.
