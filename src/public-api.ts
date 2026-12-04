// This is the package root entry point. Export only supported adapter APIs here.
export { BlockNoteEditor as NgxBlockNoteEditor } from "@blocknote/core";
export type {
  BlockNoteEditorOptions as NgxBlockNoteEditorOptions,
  PartialBlock,
} from "@blocknote/core";
export { createAngularBlockSpec } from "./create-angular-block-spec";
export type {
  AngularBlockContext,
  AngularBlockFrameOptions,
  AngularBlockSpecOptions,
} from "./create-angular-block-spec";
export { createAngularInlineContentSpec } from "./create-angular-inline-content-spec";
export type {
  AngularInlineContentContext,
  AngularInlineContentSpecOptions,
} from "./create-angular-inline-content-spec";
export { injectBlockNoteEditor } from "./block-note-editor-context";
export { createAngularStyleSpec } from "./create-angular-style-spec";
export type {
  AngularStyleContext,
  AngularStyleSpecOptions,
} from "./create-angular-style-spec";
export { NgxBlockNoteComponent } from "./ngx-blocknote.component";
export type {
  NgxBlockNoteChangeEvent,
  NgxBlockNoteFocusChangeEvent,
  NgxBlockNoteSelectionChangeEvent,
} from "./ngx-blocknote.events";
export { toBlockNoteSignal } from "./to-block-note-signal";
export type {
  BlockNoteSignalOptions,
  ReadableBlockNoteStore,
} from "./to-block-note-signal";
