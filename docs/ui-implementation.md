# Build your own Angular UI

Start with the [browser quick start](../README.md#mount-the-editor). Create
one editor for the document and pass it to `<ngx-blocknote [editor]="editor">`.
Your controls use that same editor to read state, find extensions, and run
commands.

Start with a [Bold button](#connect-a-bold-button), then
[switch between editors](#switch-between-editors). Pick a control from the
[placement table](#when-and-where-controls-appear) and use the
[browser checks](#check-your-integration) to test it.

## What to import

| Import from | What you use it for |
| --- | --- |
| `@blocknote/core` | `BlockNoteEditor` creates the editor. Helpers such as `getDefaultSlashMenuItems()` and `getDefaultBlockTypeItems()` give you options supported by its schema. |
| `@blocknote/core/extensions` | Import `FormattingToolbarExtension`, `SuggestionMenu`, `SideMenuExtension`, and other extensions here. Pass the imported extension to `editor.getExtension()` to get its instance for that editor. |
| `@r-zubkov/ngx-blocknote` | `NgxBlockNoteComponent` provides `<ngx-blocknote>`. `injectBlockNoteEditor()` gets the nearest host's editor signal. `toBlockNoteSignal()` turns an extension store into an Angular signal. |

## Connect a Bold button

Replace `src/main.ts` from the quick start with this example. Keep the
stylesheet imports from the quick start. The component creates the editor,
passes it to `<ngx-blocknote>`, and uses it for the button below the editor.
Select **BlockNote** and click **Bold**, or Tab to it and press Enter or
Space. The word becomes bold, stays selected, and focus returns to the
editor. The line below the button displays the formatting extension's
visibility request. It reads `true` for the text selection and `false`
when you move the caret and clear the selection.

```ts
import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { FormattingToolbarExtension } from "@blocknote/core/extensions";
import {
  NgxBlockNoteComponent,
  toBlockNoteSignal,
} from "@r-zubkov/ngx-blocknote";

@Component({
  selector: "app-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ngx-blocknote
      [editor]="editor"
      (contentChange)="refreshBold()"
      (selectionChange)="refreshBold()"
    />
    <button
      type="button"
      [attr.aria-pressed]="boldActive()"
      (mousedown)="$event.preventDefault()"
      (click)="toggleBold()"
    >
      Bold
    </button>
    <p>Toolbar requested: {{ toolbarRequested() }}</p>
  `,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Hello BlockNote" }],
  });

  private readonly formattingToolbar = this.editor.getExtension(
    FormattingToolbarExtension,
  );
  protected readonly toolbarRequested = this.formattingToolbar
    ? toBlockNoteSignal(this.formattingToolbar.store, { selector: (show) => show })
    : signal(false).asReadonly();

  protected readonly boldActive = signal(false);

  protected refreshBold(): void {
    this.boldActive.set(this.editor.getActiveStyles().bold === true);
  }

  protected toggleBold(): void {
    if (!this.editor.isEditable) {
      return;
    }

    this.editor.focus();
    this.editor.toggleStyles({ bold: true });
    this.refreshBold();
  }
}

bootstrapApplication(AppComponent).catch(console.error);
```

- **Toolbar visibility.** The default editor includes the formatting
  extension. `editor.getExtension(FormattingToolbarExtension)` looks up
  its instance, and `store.state` is its current boolean. Pass that
  instance's `store` to `toBlockNoteSignal()` so the template updates when
  the value changes. If the editor has no matching extension,
  `getExtension()` returns `undefined`.
- **Bold state.** The adapter's `(selectionChange)` and `(contentChange)`
  events call `refreshBold()`. The button's `aria-pressed` comes from
  `editor.getActiveStyles()`.
- **Bold action.** Canceling `mousedown` keeps the mouse press from moving
  focus. Both mouse and keyboard activation use the button's `click`
  handler. That handler focuses the editor and applies the style command.

## Place controls in your app

The example's button and host share the same component. For a separate
control, choose one of these ways to get the same editor:

- **Inside the host.** Render your control between the host's opening and
  closing tags, for example
  `<ngx-blocknote [editor]="editor"><app-editor-controls /></ngx-blocknote>`.
  In that component, declare `protected readonly editor = injectBlockNoteEditor()`.
  The field is a signal. Read the editor with `this.editor()`, for example
  from `ngOnInit` onward.
- **Elsewhere in the layout.** Give your control an editor input and pass
  the instance with `<app-editor-controls [editor]="editor" />`.

Call `toBlockNoteSignal()` in an Angular injection context, such as a
component field initializer, or pass its `injector` option. The helper
cleans up the subscription when that scope is destroyed.

## Switch between editors

`injectBlockNoteEditor()` follows the host's `[editor]` input.
`toBlockNoteSignal()` stays subscribed to the store you passed in.
Choose how long the controls should live.

**Keep the controls mounted.** Use this as `src/main.ts` with the quick
start styles. The status component stays mounted while you switch documents.
Its Angular `effect` reads the current store and registers the unsubscribe
function with `onCleanup`. Angular calls it before the effect runs again
and when the component is destroyed.

```ts
import { ChangeDetectionStrategy, Component, effect, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { FormattingToolbarExtension } from "@blocknote/core/extensions";
import {
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
} from "@r-zubkov/ngx-blocknote";

@Component({
  selector: "editor-selection-status",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Formatting toolbar requested: {{ visible() }}</p>`,
})
class EditorSelectionStatus {
  private readonly editor = injectBlockNoteEditor();
  protected readonly visible = signal(false);

  constructor() {
    effect((onCleanup) => {
      const store = this.editor().getExtension(FormattingToolbarExtension)?.store;
      this.visible.set(store?.state ?? false);
      if (store) {
        const unsubscribe = store.subscribe(({ currentVal }) => {
          this.visible.set(currentVal);
        });
        onCleanup(unsubscribe);
      }
    });
  }
}

@Component({
  selector: "app-root",
  imports: [EditorSelectionStatus, NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="active.set(first)">Document A</button>
    <button type="button" (click)="active.set(second)">Document B</button>
    <ngx-blocknote [editor]="active()">
      <editor-selection-status />
    </ngx-blocknote>
  `,
})
class AppComponent {
  protected readonly first = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "First draft" }],
  });
  protected readonly second = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Second draft" }],
  });
  protected readonly active = signal(this.first);
}

bootstrapApplication(AppComponent).catch(console.error);
```

Edit A, switch to B, select a word, then return to A. The status follows
the selection in the active editor. If B has no formatting extension,
the status resets to `false`. Switching works even when both stores start
with the same value because the effect tracks editor identity.

**Recreate the controls.** If the controls can reset on each switch, use
the [`EditorSelectionStatus` that calls `toBlockNoteSignal()`](usage.md#example-with-events-and-a-store-signal)
instead. Inside the host, wrap that component in a one-item `@for` keyed
by editor identity. Angular destroys the previous component and its store
subscription together.

```html
<ngx-blocknote [editor]="active()">
  @for (editor of [active()]; track editor) {
    <editor-selection-status />
  }
</ngx-blocknote>
```

## Integration guidelines

- **Read-only mode.** Initialize controls from `editor.isEditable` and use
  `editor.onEditableChange(callback)` to update them. Disable editing actions
  in read-only mode and recheck `editor.isEditable` before applying an edit.
- **Custom schemas.** Check `editor.schema.blockSchema` and
  `editor.schema.styleSchema` before offering a block or style. Skip controls
  whose extension is missing. For [custom renderers](usage.md#custom-renderers),
  use the same schema types as the host.
- **Localization.** Use `editor.dictionary` for built-in labels, including
  accessible names such as `editor.dictionary.side_menu.add_block_label`.
- **Popups.** Measure anchors after the browser renders the editor. Reposition
  on scroll and resize. Hide the popup when a scrolling container clips
  the entire anchor, even if the anchor is still inside the viewport.
  For a popup outside the editor, call
  `editor.registerPortalElement(element)` so BlockNote recognizes it. Call
  `editor.unregisterPortalElement(element)` when the popup is removed.
- **Cleanup.** Capture the editor when registering listeners, menu triggers,
  and popups. Release them on that editor. Use the effect's `onCleanup` for
  bindings that change with the editor and `DestroyRef.onDestroy()` for
  resources that live as long as the component.

### Keep actions tied to their document

When opening a link form, capture the editor and target range. Dismiss the
form if the editor changes, becomes read-only, or the target changes.
Before saving, verify that the range still refers to the same link. Return
focus on Save or Escape. If the user clicks elsewhere, leave focus there.

For uploads, capture the editor and block ID before awaiting the result.
Look up the block on that same editor afterward. Two documents can contain
the same block ID, so reading the active editor after `await` can put a file
in the wrong document.

## When and where controls appear

| Control | When to show it | Where to draw it |
| --- | --- | --- |
| [Formatting toolbar](#formatting-toolbar) | The `FormattingToolbarExtension` store is `true`. | At the rectangle returned by `editor.getSelectionBoundingBox()`. |
| [Slash menu](#slash-menu) | The `SuggestionMenu` store has `show: true` and `triggerCharacter: "/"`. | At the store's `referencePos` rectangle. |
| [Block side menu](#block-side-menu) | The `SideMenuExtension` store has `show: true`. | Beside the hovered block, using the store's `referencePos` rectangle. |
| [Table handles](#table-handles) | The `TableHandlesExtension` store has `show: true` and the relevant row or column index. | Beside the active row or above the active column. |

The anchor rectangles are relative to the viewport.

## Implement the interactions

### Formatting toolbar

- Use the visibility signal from the Bold example to decide when to show
  the floating toolbar. Anchor it to `editor.getSelectionBoundingBox()`.
- Read `editor.getActiveStyles()` for the buttons' pressed state. Refresh
  it and the selection rectangle on selection and document changes, even
  when the toolbar stays open. Reposition on scroll or resize and hide
  the popup if the selection is outside the visible editor area.
- Apply styles with `editor.toggleStyles()`. Keep a mouse press from
  moving focus. Give the floating toolbar `role="toolbar"`, an accessible
  name, and a keyboard entry point such as Alt+F10 from the editor. Use
  Left and Right Arrow to move between controls and Escape to return
  focus to the editor. Preserve the target selection when focus moves into
  the toolbar or a form.
- For a block type selector, use `getDefaultBlockTypeItems(editor)`. Match
  the first selected block's type and props to show its current option.
  Use the block at the caret when the selection is collapsed. The item's
  `type` is a string. In strict TypeScript, find the matching entry in
  `Object.values(editor.schema.blockSchema)` and use its typed `type` value.
  Skip the command if there is no match. Apply the
  chosen type and props to every selected block with `editor.updateBlock()`
  in one `editor.transact()` so Undo reverts the entire change.
  [Default block type selector](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FormattingToolbar/DefaultSelects/BlockTypeSelect.tsx#L93-L170)

### Slash menu

1. Get `editor.getExtension(SuggestionMenu)` and call `addSuggestionMenu()`
   with `triggerCharacter: "/"` and
   `shouldOpen: (tr) => !tr.selection.$from.parent.type.isInGroup("tableContent")`.
   This keeps `/` as text in table cells. Call `removeSuggestionMenu("/")` on teardown.
   See the [default slash trigger](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/editor/BlockNoteDefaultUI.tsx#L130-L138)
   and [menu registration](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/SuggestionMenuPopover.tsx#L45-L49).
2. Filter the schema-supported commands with
   `filterSuggestionItems(getDefaultSlashMenuItems(editor), query)`, where
   `query` comes from the store. Offer commands that open another control,
   such as the file panel or emoji picker, when that control is available.
   Render the results as a listbox and keep focus in the editor. Set
   `aria-controls` to the listbox ID and `aria-activedescendant` to the
   highlighted option's ID on the editor. If there are no results, show
   `editor.dictionary.suggestion_menu.no_items_title`, clear the active
   option, and remove `aria-activedescendant`. Clear the popup attributes
   from the editor when the menu closes.
3. Listen for `keydown` in the capture phase on `editor.domElement` while
   the menu is open. Intercept only keys the menu handles.
   Handle Arrow Up and Arrow Down before the editor moves the caret.
   Handle Enter before the editor inserts a newline when an option is
   highlighted. When the user picks an option by pointer or Enter, call
   `closeMenu()`, then `clearQuery()`, then the item's `onItemClick()`.
   Escape calls only `closeMenu()`, leaving the typed text intact.
   Let the editor handle Enter when no result is highlighted and let
   the input method editor (IME) handle keys during composition.
   [Default selection handler](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/SuggestionMenuWrapper.tsx#L37-L44)

### Block side menu

Get the side menu with `editor.getExtension(SideMenuExtension)`. Read
`blockId` when `store.state?.show` is true. The store retains the last ID
while the menu is hidden. Pass your rendered menu to
`setMenuElement(element)` so users can move from the block onto the menu.
Clear the registration with `setMenuElement(undefined)` on removal.

When the user clicks `+`, call `editor.getBlock(blockId)` and return if
the block no longer exists. Reuse an inline-content block with an empty
`content` array. For other blocks, use
`editor.insertBlocks()` to place a paragraph after the block. Hide `+` on
blocks that require insertion if your schema has no paragraph. Move the
caret with `editor.setTextCursorPosition()` and call
`openSuggestionMenu("/")` on the registered suggestion menu. The menu
opens without inserting a slash.
[Default add button](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/AddBlockButton.tsx#L25-L54)

To let users reorder blocks, add a drag handle next to `+`. Set
`draggable="true"`, call `blockDragStart(event, blockId)` on `dragstart`,
and call `blockDragEnd()` on `dragend`. Keep the handle mounted until
the drag ends. For keyboard access, offer **Move up** and **Move down**
actions wired to
`editor.moveBlocksUp(blockId)` and `editor.moveBlocksDown(blockId)`.
For actions invoked from the editor by keyboard, get the target block from
`editor.getTextCursorPosition().block`. If the drag handle opens an actions
menu, call `freezeMenu()` on open and `unfreezeMenu()` on close to keep
the menu attached to the target block.
[Default drag handle](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SideMenu/DefaultButtons/DragHandleButton.tsx#L63-L91)

### Table handles

- Get the instance with `editor.getExtension(TableHandlesExtension)`. Read
  `rowIndex`, `colIndex`, `referencePosCell`, and `referencePosTable` from
  its store. Align the row handle with the cell's vertical position and the
  column handle with its horizontal position. Use the table edges to place
  them beside or above the table.
- Use `addRowOrColumn()` and `removeRowOrColumn()` for the targeted
  row or column. For example, `addRowOrColumn(rowIndex, { orientation: "row", side: "below" })`
  inserts a row below the target. Keep the target cell while a handle menu
  is open with `freezeHandles()` and release it with `unfreezeHandles()`.
- For reordering, wire `dragstart` to `rowDragStart(event)` or
  `colDragStart(event)` and `dragend` to `dragEnd()`. Follow the default
  handle's span checks for merged cells. For cell actions, use
  `mergeCells()` and `splitCell()` when they apply to the selection.
  [Default table handle](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/TableHandles/TableHandle.tsx#L33-L94)

### Links, files, and emoji

- **Links.** Use `editor.createLink()` for a new link. For an existing link,
  get `LinkToolbarExtension` and call `getLinkAtSelection()` at the caret
  or `getLinkAtElement()` on hover. Anchor the toolbar to the returned
  `position` rectangle. Pass the link's `range.from` as the document
  position to `editLink()` or `deleteLink()`.
  [Link toolbar API](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/core/src/extensions/LinkToolbar/LinkToolbar.ts#L16-L75)
- **Files.** Read the block ID from the `FilePanelExtension` store and
  open the panel beside that block. Offer upload when `editor.uploadFile`
  is configured. Run `const result = await editor.uploadFile(file, blockId)`
  and [verify the original target](#keep-actions-tied-to-their-document)
  before applying the result. For a URL string, call
  `editor.updateBlock(blockId, { props: { url: result, name: file.name } })`.
  For a block update object, call `editor.updateBlock(blockId, result)`.
  For a URL entered by the user, update just `props.url`.
  See the [default file panel](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/FilePanel.tsx#L43-L58)
  and [upload handler](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/FilePanel/DefaultTabs/UploadTab.tsx#L50-L75).
- **Emoji.** Reuse `SuggestionMenu` with the `:` trigger. On selection,
  clear the query, close the picker, and insert the emoji with
  `editor.insertInlineContent()`.
  [Default emoji insertion](https://github.com/TypeCellOS/BlockNote/blob/v0.58.0/packages/react/src/components/SuggestionMenu/EmojiPicker/InlineEmojiPicker.tsx#L395-L399)

## Check your integration

- Mount two editors side by side. Open a menu in one and verify that the
  other editor ignores its shortcuts and keeps its document unchanged.
- Switch A → B → A with a popup open. Check that the old popup disappears
  and one action produces one edit. Repeat with an extension disabled in B.
- Open a form, then switch to read-only mode. Verify that the form closes
  and a pending submit cannot change the document.
- Scroll the editor inside a dialog. Check that popups follow their targets,
  hide when clipped, and disappear when the dialog closes.
