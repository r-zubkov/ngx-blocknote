# Using ngx-blocknote

Start with the [quick start](../README.md#quick-start) for a runnable editor
and setup instructions.

- [Editor API and signals](#editor-api)
- [Build your own Angular UI](ui-implementation.md)
- [Save and load a document](#save-and-load-a-document)
- [Custom renderers](#custom-renderers)
- [Server rendering and hydration](#server-rendering-and-hydration)

## Editor API

Your component creates and owns the editor. The host mounts it and connects its
events to Angular. When the editor changes or the host is removed, Angular
removes the host’s listeners and unmounts the editor. You can reuse the same
instance later.

Import `BlockNoteEditor` and engine types such as `BlockNoteEditorOptions`
and `PartialBlock` from `@blocknote/core`. Import `NgxBlockNoteComponent`
and the Angular helpers from `@r-zubkov/ngx-blocknote`.

| Binding             | What it does                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `[editor]`          | Supplies the required `BlockNoteEditor` instance. Set `initialContent` when you create that instance. |
| `[editable]`        | Toggles editing. Omitting it or passing `undefined` leaves the editor’s current setting in effect.    |
| `(contentChange)`   | Emits `NgxBlockNoteChangeEvent` with the editor and `getChanges()` for the transaction.               |
| `(selectionChange)` | Emits `NgxBlockNoteSelectionChangeEvent` with the editor.                                             |
| `(focusChange)`     | Emits `NgxBlockNoteFocusChangeEvent` with the editor, `focused`, and the content area’s focus event.  |

Read the document through `editor.document` and update it with BlockNote’s
editor methods. All three event types preserve your block, inline content, and
style schema types. Use `.ngx-blocknote` to style the Angular host and
`.ngx-blocknote-mount` to target the editor’s mount element.
[BlockNote editor reference](https://www.blocknotejs.org/docs/reference/editor/overview)

### Editor context and signals

- Call `injectBlockNoteEditor()` from an Angular injection context within the
  editor host. Its read-only signal follows the nearest host’s `[editor]` input.
  Read it from a template or from `ngOnInit` onward. For a custom schema, supply
  the block, inline content, and style schema types.
- Use `toBlockNoteSignal(store, { selector, equal, injector })` to read an
  extension store as a signal. It reads the initial value synchronously and
  uses `Object.is` by default. Pass an `injector` to set the cleanup scope
  explicitly or to call the helper outside an injection context.
- To keep controls mounted across editor swaps, pass a signal or a getter
  such as `() => editor().getExtension(FormattingToolbarExtension)?.store`.
  The first read after a swap selects the new store's current state. A missing
  store yields `undefined`. An Angular effect moves the subscription when it
  runs and releases it on destruction. Use an injector from the Angular app
  for this form. See [switching editors](ui-implementation.md#switch-between-editors).

### Example with events and a store signal

This version of `main.ts` displays the last content change, cursor block type,
focus state, and the formatting toolbar extension’s visibility.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { FormattingToolbarExtension } from "@blocknote/core/extensions";
import {
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
  toBlockNoteSignal,
} from "@r-zubkov/ngx-blocknote";

@Component({
  selector: "editor-selection-status",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Formatting toolbar requested: {{ toolbarVisible() ?? false }}</p>`,
})
class EditorSelectionStatus {
  private readonly editor = injectBlockNoteEditor();
  protected readonly toolbarVisible = toBlockNoteSignal(
    () => this.editor().getExtension(FormattingToolbarExtension)?.store,
    { selector: (visible) => visible },
  );
}

@Component({
  selector: "app-root",
  imports: [EditorSelectionStatus, NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="editable.set(!editable())">
      {{ editable() ? "Switch to read-only" : "Enable editing" }}
    </button>
    <ngx-blocknote
      [editor]="editor"
      [editable]="editable()"
      (contentChange)="lastChange.set($event.getChanges()[0]?.type ?? 'none')"
      (selectionChange)="cursorBlock.set($event.editor.getTextCursorPosition().block.type)"
      (focusChange)="focused.set($event.focused)"
    >
      <editor-selection-status />
    </ngx-blocknote>
    <output>Last change: {{ lastChange() }}</output>
    <p>Cursor block: {{ cursorBlock() }}</p>
    <p>Editor focused: {{ focused() }}</p>
  `,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Hello BlockNote" }],
  });
  protected readonly editable = signal(true);
  protected readonly lastChange = signal("none");
  protected readonly cursorBlock = signal<string | undefined>(undefined);
  protected readonly focused = signal(false);
}

bootstrapApplication(AppComponent).catch((error: unknown) => {
  console.error(error);
});
```

## Save and load a document

Save `editor.document` as BlockNote JSON on `(contentChange)`. Pass the saved
blocks to `initialContent` when creating the editor, using the same schema.
For a blank document, omit `initialContent`. BlockNote rejects an empty array.

Replace `src/main.ts` in the browser quick start with this example. Type in the
editor and reload the page to see the saved text.

```ts
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor, type PartialBlock } from "@blocknote/core";
import { NgxBlockNoteComponent } from "@r-zubkov/ngx-blocknote";

const storageKey = "ngx-blocknote-draft";

function loadDocument(): PartialBlock[] {
  const saved = localStorage.getItem(storageKey);
  return saved === null
    ? [{ type: "paragraph", content: "Edit me and reload the page." }]
    : (JSON.parse(saved) as PartialBlock[]);
}

@Component({
  selector: "app-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngx-blocknote [editor]="editor" (contentChange)="save()" />`,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    initialContent: loadDocument(),
  });

  protected save(): void {
    localStorage.setItem(storageKey, JSON.stringify(this.editor.document));
  }
}

bootstrapApplication(AppComponent).catch(console.error);
```

To replace the current document’s contents, call
`editor.replaceBlocks(editor.document, blocks)`. This triggers `(contentChange)`
on the mounted editor, so the example above saves the replacement. Undo can
restore the previous contents. To keep independent undo histories,
[switch editor instances](ui-implementation.md#switch-between-editors).

For storage and export formats, see [BlockNote’s format guide](https://www.blocknotejs.org/docs/foundations/supported-formats).

## Custom renderers

Register Angular-backed specs with `BlockNoteSchema.create()`. Each factory
takes a standalone component and the `EnvironmentInjector` that should provide
its dependencies. Declare a required `context` input with the corresponding
context type. Inside a renderer, read the editor from `context().editor`.
Angular creates these components separately from the host, so
`injectBlockNoteEditor()` cannot resolve the host through the renderer’s injector.

| Render                              | Factory                          | Context                       | Register in          |
| ----------------------------------- | -------------------------------- | ----------------------------- | -------------------- |
| [Custom blocks](#custom-blocks)     | `createAngularBlockSpec`         | `AngularBlockContext`         | `blockSpecs`         |
| [Inline content](#inline-content)   | `createAngularInlineContentSpec` | `AngularInlineContentContext` | `inlineContentSpecs` |
| [Text styles](#text-styles)         | `createAngularStyleSpec`         | `AngularStyleContext`         | `styleSpecs`         |
| [Frames](#frames-and-layout-blocks) | `createAngularBlockSpec`         | `AngularBlockContext`         | `blockSpecs`         |

When a renderer needs a content slot, provide a stable, empty
`data-content-dom` descendant or return it from `findContentDOM`. BlockNote
manages the contents of that element. Keep the slot in the DOM even when
an `@if` hides the renderer’s controls.

### Custom blocks

Use a content slot for blocks with `inline` or `plain` content. Narrow
`context().renderMode` to `live` before calling `updateBlock`.

Replace `src/main.ts` in the browser quick start to add a single editable callout.
The schema keeps the default blocks and adds `callout`.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  inject,
  input,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
} from "@blocknote/core";
import {
  createAngularBlockSpec,
  NgxBlockNoteComponent,
  type AngularBlockContext,
} from "@r-zubkov/ngx-blocknote";

const calloutConfig = {
  type: "callout",
  content: "inline",
  propSchema: { label: { default: "Note" } },
} as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside>
      <strong contenteditable="false">{{ context().block.props.label }}</strong>
      <div data-content-dom></div>
    </aside>
  `,
})
class CalloutBlock {
  readonly context = input.required<AngularBlockContext<typeof calloutConfig>>();
}

@Component({
  selector: "app-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngx-blocknote [editor]="editor" />`,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    schema: BlockNoteSchema.create({
      blockSpecs: {
        ...defaultBlockSpecs,
        callout: createAngularBlockSpec(calloutConfig, {
          component: CalloutBlock,
          environmentInjector: inject(EnvironmentInjector),
        }),
      },
    }),
    initialContent: [{ type: "callout", content: "Edit this callout." }],
  });
}

bootstrapApplication(AppComponent).catch(console.error);
```

### Inline content

Use `content: "none"` for atomic inline components that render from props, such
as a mention. Use a content slot for `plain` or `styled` inline content.

`updateInlineContent()` replaces the entire inline element. To change one prop
and preserve any editable text and other props, copy the current element.
For example, add this method to `Mention` in the [combined example](#example-with-a-custom-schema).

```ts
rename(label: string): void {
  const current = this.context();
  if (current.renderMode === "live" && current.editor.isEditable) {
    current.updateInlineContent({
      ...current.inlineContent,
      props: { ...current.inlineContent.props, label },
    });
  }
}
```

### Text styles

Use a content slot to wrap the styled text. The value in `context().value` is
`true` for boolean styles and a string for string styles. See the `Emphasis`
component in the [combined example](#example-with-a-custom-schema).

### Frames and layout blocks

Set `content: "none"` and `layoutOnly: true` for a layout block. Give its child
blocks a stable, empty `data-frame-slot` or resolve it with `findFrameSlot`.
See the `LayoutBlock` component in the [combined example](#example-with-a-custom-schema).

For a regular block, use `frame: { component, findFrameSlot }` to wrap its
content and children in another Angular component. Set `contenteditable="false"`
on frame controls outside the slot.

### HTML import and export

Use `editor.blocksToFullHTML()` to preserve the block structure for reimport
with `editor.tryParseHTMLToBlocks()`. For HTML intended for other applications,
use `editor.blocksToHTMLLossy()`. Supply `toExternalHTML` to customize that
markup and `parse` to recognize it on import. A custom block export can supply
`childrenDOM` to keep nested blocks inside the markup.

By default, the adapter takes a snapshot of the Angular component and releases
the view immediately. Wrap editing controls in
`@if (context().renderMode === "live")` to keep them out of the exported HTML.

### Example with a custom schema

Save this as `custom-schema.ts`. Use `CustomSchemaEditor` as a standalone
route component or import it into another component and render
`<custom-schema-editor />`. The example groups an alert in a layout and
places a styled word and an atomic mention inside the alert’s editable text.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  inject,
  input,
} from "@angular/core";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  defaultStyleSpecs,
} from "@blocknote/core";
import {
  createAngularBlockSpec,
  createAngularInlineContentSpec,
  createAngularStyleSpec,
  NgxBlockNoteComponent,
  type AngularBlockContext,
  type AngularInlineContentContext,
  type AngularStyleContext,
} from "@r-zubkov/ngx-blocknote";

const alertConfig = {
  type: "alert",
  content: "inline",
  propSchema: { tone: { default: "info", values: ["info", "warning"] } },
} as const;

const layoutConfig = {
  type: "layout",
  layoutOnly: true,
  content: "none",
  propSchema: {},
} as const;

const mentionConfig = {
  type: "mention",
  content: "none",
  propSchema: { label: { default: "" } },
} as const;

const emphasisConfig = { type: "emphasis", propSchema: "string" } as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside [attr.data-alert]="context().block.props.tone">
      <strong contenteditable="false">{{ context().block.props.tone }}</strong>
      <div data-content-dom></div>
    </aside>
  `,
})
class AlertBlock {
  readonly context = input.required<AngularBlockContext<typeof alertConfig>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section aria-label="Grouped blocks" data-frame-slot></section>`,
})
class LayoutBlock {
  readonly context = input.required<AngularBlockContext<typeof layoutConfig>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span contenteditable="false">@{{ context().inlineContent.props.label }}</span>`,
})
class Mention {
  readonly context =
    input.required<AngularInlineContentContext<typeof mentionConfig>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<mark [attr.data-emphasis]="context().value" data-content-dom></mark>`,
})
class Emphasis {
  readonly context = input.required<AngularStyleContext<typeof emphasisConfig>>();
}

export function createCustomEditor(environmentInjector: EnvironmentInjector) {
  const schema = BlockNoteSchema.create({
    blockSpecs: {
      paragraph: defaultBlockSpecs.paragraph,
      alert: createAngularBlockSpec(alertConfig, {
        component: AlertBlock,
        environmentInjector,
      }),
      layout: createAngularBlockSpec(layoutConfig, {
        component: LayoutBlock,
        environmentInjector,
      }),
    },
    inlineContentSpecs: {
      ...defaultInlineContentSpecs,
      mention: createAngularInlineContentSpec(mentionConfig, {
        component: Mention,
        environmentInjector,
      }),
    },
    styleSpecs: {
      ...defaultStyleSpecs,
      emphasis: createAngularStyleSpec(emphasisConfig, {
        component: Emphasis,
        environmentInjector,
      }),
    },
  });

  return BlockNoteEditor.create({
    schema,
    initialContent: [
      {
        type: "layout",
        children: [
          {
            type: "alert",
            props: { tone: "warning" },
            content: [
              { type: "text", text: "Review", styles: { emphasis: "urgent" } },
              " with ",
              { type: "mention", props: { label: "Ada" } },
            ],
          },
        ],
      },
    ],
  });
}

@Component({
  selector: "custom-schema-editor",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngx-blocknote [editor]="editor" />`,
})
export class CustomSchemaEditor {
  protected readonly editor = createCustomEditor(inject(EnvironmentInjector));
}
```

## Server rendering and hydration

In an Angular SSR app, enable hydration in the shared `app.config.ts` used by
the browser and server bootstraps. Add the provider to your existing config.

```ts
import type { ApplicationConfig } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";

export const appConfig: ApplicationConfig = {
  providers: [provideClientHydration()],
};
```

The server renders an empty editor mount. Angular reuses that element on the
client, where the adapter mounts your editor. Keep the host and projected
content consistent across both renders, and run DOM-dependent work such as
custom HTML export in the browser. The custom schema example can run on a
hydrated route.
