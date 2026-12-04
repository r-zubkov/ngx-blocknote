# Architecture

## Editor host

The [host component](../src/ngx-blocknote.component.ts) mounts a caller-owned
editor. On a swap, it removes old subscriptions and unmounts the old instance
before binding the new one. On teardown, it releases those resources and leaves
editor destruction to the caller. Initial content belongs to editor creation
options. Later changes use the editor API.

SSR emits an empty mount element that hydration reuses. The host mounts the
interactive editor only in the browser. Keep module evaluation and server
rendering safe without DOM globals or layout APIs. BlockNote handles
high-frequency editor and layout work. Angular signals and outputs carry
consumer-visible changes.

## Custom renderers

BlockNote's node-view hooks need `dom` and, for editable content, `contentDOM`
synchronously. The [shared renderer](../src/angular-view-renderer.ts) uses a
caller-supplied Angular `EnvironmentInjector` and public programmatic rendering
APIs. It creates the component, applies typed context inputs, and runs local
change detection before returning the DOM. Keep `contentDOM` a descendant of
the renderer host so BlockNote can manage its content.

Live renderers update the existing Angular view. Teardown detaches and destroys
the view exactly once, including on failure. External HTML uses a synchronous
snapshot and releases the Angular view before returning the DOM. Keep Angular
view bookkeeping and ProseMirror node-view details internal.

## Package and compatibility boundaries

The [public entry point](../src/public-api.ts) and [usage guide](../docs/usage.md)
describe the adapter API. The [manifest](../package.json) defines the peer and
engine ranges. Keep the [public compatibility table](../README.md#compatibility)
and consumer fixtures aligned when support changes.

Consumers supply Angular and BlockNote. Angular defines the RxJS requirement.
The library ships as ESM in Angular Package Format with partial compilation.
Collaboration engines and concrete UI libraries stay outside the adapter.
Preserve the documented BlockNote CSS imports and keep TypeScript entry points
tree-shakeable.

Focus regression coverage on editor mount, swap and remount, typed events and
stores, custom renderers and serialization, SSR and hydration, and route teardown.
The [Chromium fixtures](../tests/render-spike) exercise adapter behavior. The
[clean consumer](../tests/clean-consumer) checks package-root types and Node
imports. The [packed browser suite](../tests/packed-consumer.spec.ts) covers
editing, read-only mode, hydration, and cleanup.

## Licensing

Keep [LICENSE](../LICENSE) and [NOTICE](../NOTICE) in the published tarball.
Verify the license before incorporating third-party material, preserve existing
notices, and record upstream source paths and revisions in `NOTICE`. Include
the upstream reference in any substantially adapted source file.
