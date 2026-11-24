import { inject, InjectionToken } from "@angular/core";
import type { EnvironmentInjector, Signal } from "@angular/core";
import type {
  BlockNoteEditor,
  BlockSchema,
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentSchema,
  StyleSchema,
} from "@blocknote/core";

export const BLOCK_NOTE_EDITOR_CONTEXT = new InjectionToken<{
  readonly editor: Signal<unknown>;
  readonly environmentInjector: EnvironmentInjector;
}>("NgxBlockNoteComponent editor context");

/**
 * Reads the nearest host's editor as a signal from an Angular injection context.
 * For a custom schema, pass the same schema types as the host's editor.
 */
export function injectBlockNoteEditor<
  BSchema extends BlockSchema = DefaultBlockSchema,
  ISchema extends InlineContentSchema = DefaultInlineContentSchema,
  SSchema extends StyleSchema = DefaultStyleSchema,
>(): Signal<BlockNoteEditor<BSchema, ISchema, SSchema>> {
  const context = inject(BLOCK_NOTE_EDITOR_CONTEXT, { optional: true });
  if (context === null) {
    throw new Error(
      "injectBlockNoteEditor() requires an enclosing NgxBlockNoteComponent.",
    );
  }
  // Angular DI resolves the host instance, but cannot carry schema parameters.
  return context.editor as Signal<BlockNoteEditor<BSchema, ISchema, SSchema>>;
}
