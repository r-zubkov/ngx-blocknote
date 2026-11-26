# ADR-002: Public Angular API draft

Status: accepted for the host, events, context, and signal adapter; the renderer
architecture is validated by `RENDER-001`, while final factory generics remain
unexported until their implementation tasks

Date: 2026-11-23

## Context

The first public API must preserve all three BlockNote schema generics, keep the
editor caller-owned, and avoid document two-way binding. Angular custom
renderers also need a naming and context direction before the synchronous
rendering spike, but their factory signatures cannot be frozen before that
spike proves the DOM and teardown model.

## Host component

The standalone host component is named `NgxBlockNoteComponent` and uses the
selector `ngx-blocknote`. It has `OnPush` change detection and no dependency on
a UI component library.

Its public inputs are:

- `editor`, required: the caller-owned
  `BlockNoteEditor<BSchema, ISchema, SSchema>` to mount;
- `editable`, optional: when supplied, it updates `editor.isEditable`; when
  omitted, it leaves the editor's current editable state unchanged.

The host does not accept document content, does not create the editor, and does
not destroy it. Initial content remains an editor-creation option. Replacing
`editor` causes exact teardown of the old mount and listeners before the new
instance is bound.

The intended declaration shape is:

```ts
export class NgxBlockNoteComponent<
  BSchema extends BlockSchema = DefaultBlockSchema,
  ISchema extends InlineContentSchema = DefaultInlineContentSchema,
  SSchema extends StyleSchema = DefaultStyleSchema,
> {
  readonly editor = input.required<
    BlockNoteEditor<BSchema, ISchema, SSchema>
  >();
  readonly editable = input<boolean | undefined>(undefined);

  readonly contentChange = output<
    NgxBlockNoteChangeEvent<BSchema, ISchema, SSchema>
  >();
  readonly selectionChange = output<
    NgxBlockNoteSelectionChangeEvent<BSchema, ISchema, SSchema>
  >();
  readonly focusChange = output<
    NgxBlockNoteFocusChangeEvent<BSchema, ISchema, SSchema>
  >();
}
```

## Event payloads

Outputs use adapter-owned payload names while deriving their callback context
from the installed public `@blocknote/core` types. This prevents the adapter
from duplicating upstream change or focus payload definitions.

```ts
type ChangeContext<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = Parameters<
  Parameters<BlockNoteEditor<BSchema, ISchema, SSchema>["onChange"]>[0]
>[1];

type FocusContext<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = Parameters<
  Parameters<BlockNoteEditor<BSchema, ISchema, SSchema>["onFocusChange"]>[0]
>[1];

export type NgxBlockNoteChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = ChangeContext<BSchema, ISchema, SSchema> & {
  editor: BlockNoteEditor<BSchema, ISchema, SSchema>;
};

export interface NgxBlockNoteSelectionChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> {
  editor: BlockNoteEditor<BSchema, ISchema, SSchema>;
}

export type NgxBlockNoteFocusChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = FocusContext<BSchema, ISchema, SSchema> & {
  editor: BlockNoteEditor<BSchema, ISchema, SSchema>;
};
```

`contentChange` carries BlockNote's typed `getChanges` callback rather than
eagerly calculating changes for consumers that do not need them.

## Store-to-signal adapter

The generic adapter is named `toBlockNoteSignal`. It accepts the public store
shape needed by the adapter rather than an upstream internal store class:

```ts
import type { Injector, Signal, ValueEqualityFn } from "@angular/core";
import type { Store } from "@blocknote/core";

export type ReadableBlockNoteStore<State> = Readonly<
  Pick<Store<State>, "state" | "subscribe">
>;

export interface BlockNoteSignalOptions<State, Selected> {
  selector: (state: State) => Selected;
  equal?: ValueEqualityFn<Selected>;
  injector?: Injector;
}

export function toBlockNoteSignal<State, Selected>(
  store: ReadableBlockNoteStore<State>,
  options: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected>;
```

BlockNote 0.57 exposes `state` and sends `currentVal` in subscription
notifications. The signal is initialized synchronously from `state`, uses
`Object.is` when `equal` is omitted, and unsubscribes through `DestroyRef`.
The optional `injector` supports creation outside an immediate injection
context. No feature-specific store helpers are part of the initial API.

## Scoped editor context

`NgxBlockNoteComponent` provides an instance-local context. Consumers retrieve
the nearest host's editor through:

```ts
export function injectBlockNoteEditor<
  BSchema extends BlockSchema = DefaultBlockSchema,
  ISchema extends InlineContentSchema = DefaultInlineContentSchema,
  SSchema extends StyleSchema = DefaultStyleSchema,
>(): Signal<BlockNoteEditor<BSchema, ISchema, SSchema>>;
```

The returned signal changes when the host input changes. Calling the helper
without a host provider throws an error that names `NgxBlockNoteComponent`.
Each host owns its provider, so nested editors cannot share context state.

The internal context also carries the host's `EnvironmentInjector` for Angular
custom renderers. That internal carrier is not a public consumer service.

## Renderer API direction

The intended factory names are:

- `createAngularBlockSpec`;
- `createAngularInlineContentSpec`;
- `createAngularStyleSpec`.

All renderer contexts will carry the typed editor, current typed block/inline
content/style data, update callbacks, render mode, and deterministic teardown.
Block and inline contexts additionally expose a content-DOM handoff when their
content mode requires one. Layout blocks and frames extend the block context
without exposing ProseMirror types to normal consumers.

`RENDER-001` accepted the rendering model in
`ADR-003-SYNCHRONOUS-ANGULAR-RENDERING.md`: use public Angular
`createComponent` with a caller-provided `EnvironmentInjector`, assign context
through component inputs, render and locate a dedicated `contentDOM`
synchronously, and use idempotent detach/destroy bookkeeping. External HTML is
a render-then-destroy snapshot. `editor.elementRenderer` is not required.

`RENDER-003` exports `createAngularBlockSpec(config, options)`,
`AngularBlockSpecOptions`, and `AngularBlockContext`. The component receives a
required `context` signal input with the typed block and editor. The live mode
adds a typed props/content update callback. Content-bearing blocks hand off a
stable descendant via `data-content-dom` or `findContentDOM`. The factory
returns a BlockNote spec with optional HTML parsing and external serialization
hooks. Angular owns component resources and BlockNote owns slot contents.

`RENDER-004` exports `createAngularInlineContentSpec(config, options)`,
`AngularInlineContentSpecOptions`, and `AngularInlineContentContext`. The
context input carries typed inline content and editor in both render modes.
Live contexts add the current node, `getPos`, and a typed replacement callback.
Plain and styled content use a stable inline descendant as `contentDOM`,
resolved by `data-content-dom` or `findContentDOM`. External HTML uses a
synchronous snapshot by default. An optional external HTML hook may provide
custom markup and pair it with the optional parser.

On the BlockNote `0.57.0` baseline the inline render hook forwards the returned
node-view object to ProseMirror. The adapter uses its `update` method to refresh
the Angular context while retaining the editable slot. The replacement callback
reads the current node size through the public editor transaction. The Chromium
scenario covers typing in the slot followed by replacement.

`RENDER-005` exports `createAngularStyleSpec(config, options)`,
`AngularStyleSpecOptions`, and `AngularStyleContext`. The component's required
`context` signal input receives the typed editor, render mode, and style value
(`true` for a boolean mark or a string for a string-valued mark). The renderer
hands a stable inline descendant to BlockNote through `data-content-dom` or
`findContentDOM`. Edit styles through the editor's selection-based style API.
An optional parser accepts custom HTML. Full HTML uses a synchronous Angular
snapshot, and external HTML can use a supplied DOM and text slot instead.

The internal `block-note-style-mark.ts` compatibility module is tested against
the pinned BlockNote `0.57.0` development version. It extends the mark returned
by `createStyleSpec` to give ProseMirror the Angular teardown callback. This
relies on BlockNote configuring the mark with the owning editor in
`options.editor` and storing the string value in `mark.attrs.stringValue`.
BlockNote's parser and style attributes are reused. The Chromium test covers
mark creation and removal, selection, clipboard HTML, serialization, and
unmount/remount.

`RENDER-006` maps layout-only components and optional frames for regular
blocks to BlockNote's public `renderFrame` hook. Both use
`AngularBlockContext` and the shared synchronous renderer. The frame provides
one stable descendant via `data-frame-slot` or `findFrameSlot`. BlockNote
owns the slot's content, stamps layout block identity and props on the frame
root, and controls editability. Full and lossy HTML use detached snapshots.
An explicit external HTML override can choose where children go via
`childrenDOM`.

## Export policy

Only supported symbols are exported from `public-api.ts`. Internal injection
tokens, mount coordination, view bookkeeping, and compatibility shims are not
public. No public signature imports from an upstream `src` path or exposes
React, React DOM, ProseMirror view internals, or `any`.

## Compile examples to add in the workspace

`WS-001` and later type-fixture tasks must compile both shapes below from the
package root:

```ts
const defaultEditor = BlockNoteEditor.create();
const defaultEditorInput: BlockNoteEditor<
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema
> = defaultEditor;
```

```ts
const customSchema = BlockNoteSchema.create().extend({
  blockSpecs: { alert: alertBlockSpec },
});
const customEditor = BlockNoteEditor.create({ schema: customSchema });
// The host input and every emitted event must retain typeof customEditor.
```

Neither fixture may use a public cast or an `any` escape hatch.

## Consequences

The MVP remains an uncontrolled editor host with typed observation APIs. The
names above can be implemented independently of renderer internals, while the
highest-risk renderer signatures remain changeable until they are tested in a
real browser.
