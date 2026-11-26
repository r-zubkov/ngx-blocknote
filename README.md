# ngx-blocknote

`ngx-blocknote` is a headless Angular 22 zoneless adapter for `@blocknote/core`.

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
import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { NgxBlockNoteComponent } from "ngx-blocknote";

@Component({
  selector: "app-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="editable.set(!editable())">
      {{ editable() ? "Switch to read-only" : "Enable editing" }}
    </button>
    <ngx-blocknote
      [editor]="editor"
      [editable]="editable()"
      (contentChange)="lastChange.set($event.getChanges()[0]?.type ?? 'none')"
    />
    <output>Last change: {{ lastChange() }}</output>
  `,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Hello BlockNote" }],
  });
  protected readonly editable = signal(true);
  protected readonly lastChange = signal("none");
}

bootstrapApplication(AppComponent).catch((error: unknown) => {
  console.error(error);
});
```

Create the editor once and pass it to `[editor]`. The adapter mounts the editor
and unmounts it when the Angular host is removed. Read the current document
through `editor.document` and update it through BlockNote's editor API.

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

With Angular hydration enabled, the server renders an empty mount element.
Angular reuses that element on the client, and the adapter mounts the
caller-owned editor in it during a browser render. Keep the host and its
projected content consistent between the server and the initial client render.
Run any browser-only editor setup in the browser.

## Angular custom blocks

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
