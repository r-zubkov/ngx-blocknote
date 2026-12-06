# Build your own Angular UI

Start with the [browser quick start](../README.md#mount-the-editor) and choose
the controls your app needs. BlockNote’s built-in blocks are already editable.

## Choose the controls

- **Formatting toolbar.** Render controls for the styles your schema supports,
  such as bold, italic, and underline. Use `editor.getActiveStyles()` to show
  active styles and `editor.toggleStyles()` to change them. Use the
  `FormattingToolbarExtension` store to control visibility. Refresh the active
  styles and toolbar position on selection or document changes, even when the
  toolbar stays open.
- **Slash menu.** Register `/` on `SuggestionMenu` with
  `addSuggestionMenu({ triggerCharacter: "/" })`. Keep focus in the editor as
  the user types and use the store’s query to filter commands from
  `getDefaultSlashMenuItems(editor)`. Support both keyboard and pointer
  selection. When an item is chosen, call `closeMenu()`, then `clearQuery()`,
  then the item’s `onItemClick()`. On Escape, call only `closeMenu()` to keep
  the typed text.
- **Block side menu.** Render controls next to the hovered block, such as a `+`
  button or drag handle. Read the block and position from `SideMenuExtension`
  and register your menu element with `setMenuElement()`.

For additional features, use `LinkToolbarExtension`, `FilePanelExtension`, or
`TableHandlesExtension` as starting points for link editing, file controls, or
table controls. Import these extensions and slash menu helpers from
`@blocknote/core/extensions`.

## Connect the controls

Place your Angular controls inside `<ngx-blocknote>` and call
`injectBlockNoteEditor()` to access the host’s editor. For a component outside
the host, pass the same editor instance as an input. Look up extensions with
`editor.getExtension()` and use `toBlockNoteSignal()` to read their stores in
your templates. Call editor commands when a user activates a control.

Reflect the current selection and editable state in your controls. Preserve
the selection each command applies to. If a form takes focus, return it to
the editor after the form is confirmed or canceled.

Register overlays outside the editor with `editor.registerPortalElement()` and
call `editor.unregisterPortalElement()` when they are removed. When the editor
instance changes, clean up the old subscriptions and subscribe to the new
instance.

The [events and store signal example](usage.md#example-with-events-and-a-store-signal)
shows how to read the formatting toolbar’s visibility in Angular.
