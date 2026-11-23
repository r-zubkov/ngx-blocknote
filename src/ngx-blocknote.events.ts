import type {
  BlockNoteEditor,
  BlockSchema,
  InlineContentSchema,
  StyleSchema,
} from "@blocknote/core";

/** A document change with BlockNote's lazy, transaction-specific getChanges callback. */
export type NgxBlockNoteChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = NgxBlockNoteSelectionChangeEvent<BSchema, ISchema, SSchema> &
  Parameters<
    Parameters<BlockNoteEditor<BSchema, ISchema, SSchema>["onChange"]>[0]
  >[1];

/** A cursor or selection change in the supplied editor. */
export interface NgxBlockNoteSelectionChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> {
  editor: BlockNoteEditor<BSchema, ISchema, SSchema>;
}

/** A DOM focus change in the editor's content area. */
export type NgxBlockNoteFocusChangeEvent<
  BSchema extends BlockSchema,
  ISchema extends InlineContentSchema,
  SSchema extends StyleSchema,
> = NgxBlockNoteSelectionChangeEvent<BSchema, ISchema, SSchema> &
  Parameters<
    Parameters<BlockNoteEditor<BSchema, ISchema, SSchema>["onFocusChange"]>[0]
  >[1];
