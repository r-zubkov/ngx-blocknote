# ngx-blocknote

`ngx-blocknote` is a headless Angular 22 zoneless adapter for `@blocknote/core`.

## Supported versions

| Dependency | Supported versions |
| --- | --- |
| `@angular/core` and `@angular/common` | `>=22.3.0 <23.0.0`, using Angular's default zoneless change detection |
| `@blocknote/core` | `>=0.57.0 <0.58.0` |
| `rxjs` | `^7.4.0` |
| Node.js | `^22.22.3`, `^24.15.0`, or `>=26.0.0`, subject to the Angular toolchain's requirements |
| TypeScript | Angular-compatible `6.0.x` |

Check the compatibility table for your Angular version when choosing Node.js
and TypeScript. [Angular version compatibility](https://angular.dev/reference/versions)

## Quick start

Install the editor and adapter in your Angular 22 app. During development,
replace `ngx-blocknote` in the command with the path to the packed archive.

```sh
pnpm add @blocknote/core@0.57.0 ngx-blocknote
```

Add the stylesheet imports below to your global styles. In a standalone
browser app, use this example as your `main.ts` and match the root selector in
`index.html` with `<app-root></app-root>`.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  signal,
  type OnInit,
  type Signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { FormattingToolbarExtension } from "@blocknote/core/extensions";
import {
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
  toBlockNoteSignal,
} from "ngx-blocknote";

@Component({
  selector: "editor-selection-status",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Formatting toolbar requested: {{ toolbarVisible?.() ?? false }}</p>`,
})
class EditorSelectionStatus implements OnInit {
  private readonly editor = injectBlockNoteEditor();
  private readonly injector = inject(Injector);
  protected toolbarVisible?: Signal<boolean>;

  ngOnInit(): void {
    const toolbar = this.editor().getExtension(FormattingToolbarExtension);
    if (toolbar) {
      this.toolbarVisible = toBlockNoteSignal(toolbar.store, {
        injector: this.injector,
        selector: (visible) => visible,
      });
    }
  }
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

## Editor ownership, inputs, and outputs

Create the editor and pass it to the required `[editor]` input. The caller owns
the instance and can reuse it after the host is removed. When `[editor]`
changes, the host removes its listeners and unmounts the previous editor before
mounting the replacement. Use `initialContent` when creating the editor, read
the current document through `editor.document`, and make changes through
BlockNote's editor API.

The optional `[editable]` input sets the current editor's editability. If it is
omitted or `undefined`, the host leaves the editor's current value in effect.

| Output | Payload |
| --- | --- |
| `contentChange` | `NgxBlockNoteChangeEvent` with `editor` and lazy `getChanges()` for that transaction |
| `selectionChange` | `NgxBlockNoteSelectionChangeEvent` with `editor`. Read the cursor or selection through its API. |
| `focusChange` | `NgxBlockNoteFocusChangeEvent` with `editor`, `focused`, and the DOM `event` |

All three event types carry the editor's block, inline content, and style
schema types.

## Editor context and store signals

Call `injectBlockNoteEditor()` in an Angular injection context inside a host,
such as the projected status component in the quick start. It returns a
read-only signal for the nearest host's current editor and follows replacements
of `[editor]`. Supply the three schema types when the host uses a custom schema.
Read the signal in the template or from `ngOnInit` onward, once Angular has
set the required `[editor]` input.

`toBlockNoteSignal(store, { selector, equal, injector })` reads a public
BlockNote store and exposes the selected value as a read-only Angular signal.
It reads the initial value synchronously, uses `Object.is` by default, and
unsubscribes when the owning Angular context is destroyed. Pass an `injector`
to scope cleanup explicitly or when calling outside an injection context.
The quick start uses the formatting toolbar extension's store to display when
the extension requests a toolbar. The subscription stays with that store for
the component's lifetime. If your host swaps editors, scope the store reader
to a component instance per editor so the old subscription is cleaned up.

## Styles and fonts

Import BlockNote's stylesheet from the application's global stylesheet.
Import the Inter stylesheet as well if the application should load BlockNote's
bundled Inter fonts.

```css
@import "@blocknote/core/fonts/inter.css";
@import "@blocknote/core/style.css";
```

Add a `styles.d.ts` file under your application's source directory so
TypeScript can resolve the stylesheet import in BlockNote's declarations.
Make sure the application tsconfig includes the file.

```ts
declare module "*.css";
```

Use `.ngx-blocknote` for layout around the host and `.ngx-blocknote-mount` for
the editor's mount element. The adapter adds no global CSS.

## Server rendering and hydration

In an Angular SSR app, put hydration in the shared application config so both
the browser and server bootstraps receive it. Save this as `app.config.ts` and
use the config in your existing Angular SSR setup. Keep your server-specific
providers in the server config.

```ts
import type { ApplicationConfig } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";

export const appConfig: ApplicationConfig = {
  providers: [provideClientHydration()],
};
```

With Angular hydration enabled, the server renders an empty mount element.
Angular reuses that element on the client, and the adapter mounts the
caller-owned editor in it during a browser render. Keep the host and its
projected content consistent between the server and the initial client render.
Run DOM-dependent work, such as custom HTML export or browser-only extensions,
after the browser render. The custom schema below uses SSR-safe editor creation
and can be used as the editor route in a hydrated Angular app.

## Angular custom renderers

### Blocks and frames

Create a BlockNote spec with `createAngularBlockSpec(config, options)`
and register it in `BlockNoteSchema.create({ blockSpecs })`. Pass a standalone
component and its `EnvironmentInjector` in the options. The component declares
`context = input.required<AngularBlockContext<typeof config>>()`. For a custom
editor schema, supply the block, inline content, and style schemas as the
remaining type arguments to `AngularBlockContext`.

For `inline` and `plain` content, give BlockNote a stable, initially empty
descendant marked `data-content-dom`, or provide a `findContentDOM` callback.
BlockNote manages the contents of that element.
Read `context()` and narrow its `renderMode` to `live` before calling
`updateBlock` to update the block's props or content.

For a layout block, set `content: "none"` and `layoutOnly: true`. Its component
provides a stable, empty descendant marked `data-frame-slot` for the child
blocks. Use `findFrameSlot` to resolve a custom slot. To wrap a regular block's
content and children, pass a second component in `frame: { component, findFrameSlot }`.
Both components use the same typed context. Set `contenteditable="false"` on
frame controls outside the slot and let the slot inherit the editor's editable
state.

For external HTML, provide `toExternalHTML` to customize the markup. Returning
`undefined` uses Angular snapshots of the content and frame, with each view
released immediately after rendering. A custom export can supply `childrenDOM`
to keep nested blocks inside its markup. An optional `parse` callback recognizes imported HTML and returns
typed block props. Use BlockNote's `blocksToFullHTML` to preserve the complete
block structure for an HTML round trip.

### Inline content and text styles

Register `createAngularInlineContentSpec` in `inlineContentSpecs` and
`createAngularStyleSpec` in `styleSpecs`. Each standalone component declares a
required `context` input with `AngularInlineContentContext` or
`AngularStyleContext`, respectively, and receives the same editor and render
mode as a block renderer. Add an empty `data-content-dom` descendant for
`plain` and `styled` inline content and for text styles. Atomic inline content
uses `content: "none"` and renders from props. In `live` mode,
`updateInlineContent` replaces the inline value. A style receives `true` for a
boolean style or the configured string for a string style.

Both factories accept `findContentDOM`, `parse`, and `toExternalHTML`. Use
`parse` to recognize your markup on import and `toExternalHTML` when exported
markup should differ from the component snapshot.

### Alert, mention, text style, and layout

Save this example as `custom-schema.ts` and use `CustomSchemaEditor` as a
standalone Angular route component or embed `<custom-schema-editor />` in
another component. Load the same global styles as in the quick start.

The layout's frame slot holds an alert block. The alert's content slot holds
editable text with a styled word and an atomic mention. The mention displays
its label from props, while the text style leaves its text slot for BlockNote.
The example creates its editor in the route component's injection environment.
On the server, the host renders an empty mount element.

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
} from "ngx-blocknote";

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
