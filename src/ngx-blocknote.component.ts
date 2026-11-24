import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from "@angular/core";
import type {
  BlockNoteEditor,
  BlockSchema,
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentSchema,
  StyleSchema,
} from "@blocknote/core";
import { BLOCK_NOTE_EDITOR_CONTEXT } from "./block-note-editor-context";
import type {
  NgxBlockNoteChangeEvent,
  NgxBlockNoteFocusChangeEvent,
  NgxBlockNoteSelectionChangeEvent,
} from "./ngx-blocknote.events";

/** Hosts the currently supplied caller-owned BlockNote editor. */
@Component({
  selector: "ngx-blocknote",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ngx-blocknote" },
  // SSR and hydration share this empty mount element. Angular never renders
  // children inside it, so BlockNote owns its contents after the browser render.
  template: '<div #mountPoint class="ngx-blocknote-mount"></div><ng-content />',
  providers: [
    {
      provide: BLOCK_NOTE_EDITOR_CONTEXT,
      useFactory: () => ({
        editor: inject(NgxBlockNoteComponent).editor,
        environmentInjector: inject(EnvironmentInjector),
      }),
    },
  ],
})
export class NgxBlockNoteComponent<
  BSchema extends BlockSchema = DefaultBlockSchema,
  ISchema extends InlineContentSchema = DefaultInlineContentSchema,
  SSchema extends StyleSchema = DefaultStyleSchema,
> {
  readonly editor =
    input.required<BlockNoteEditor<BSchema, ISchema, SSchema>>();

  /** When undefined, leaves the caller's editable state as it is. */
  readonly editable = input<boolean>();

  /** Emits on document changes with a lazy getChanges callback. */
  readonly contentChange =
    output<NgxBlockNoteChangeEvent<BSchema, ISchema, SSchema>>();

  /** Emits when the cursor or selection changes. */
  readonly selectionChange =
    output<NgxBlockNoteSelectionChangeEvent<BSchema, ISchema, SSchema>>();

  /** Emits when the editor's content area gains or loses DOM focus. */
  readonly focusChange =
    output<NgxBlockNoteFocusChangeEvent<BSchema, ISchema, SSchema>>();

  private readonly mountPoint =
    viewChild.required<ElementRef<HTMLDivElement>>("mountPoint");

  constructor() {
    const destroyRef = inject(DestroyRef);
    let mountedEditor: BlockNoteEditor<BSchema, ISchema, SSchema> | undefined;
    let unsubscribe: (() => void)[] = [];

    const unmount = () => {
      const editor = mountedEditor;
      mountedEditor = undefined;
      const listeners = unsubscribe;
      unsubscribe = [];
      for (const remove of listeners) {
        remove();
      }
      editor?.unmount();
    };
    destroyRef.onDestroy(unmount);

    // Render effects run only in the browser, after the host view is rendered.
    afterRenderEffect({
      mixedReadWrite: () => {
        const editor = this.editor();
        const editable = this.editable();
        const element = this.mountPoint().nativeElement;

        // Upstream callbacks may read their own signals during editor operations.
        untracked(() => {
          const swapping = mountedEditor !== editor;
          if (swapping) {
            unmount();
          }
          if (editable !== undefined) {
            const dom = swapping ? undefined : editor.domElement;
            const tabIndex = dom?.getAttribute("tabindex");
            const wasFocused = dom?.matches(":focus");
            editor.isEditable = editable;
            // BlockNote 0.57 can lose its tabindex when toggling to read-only.
            if (dom && tabIndex != null && !dom.hasAttribute("tabindex")) {
              dom.setAttribute("tabindex", tabIndex);
              if (wasFocused) {
                dom.focus({ preventScroll: true });
              }
            }
          }
          if (swapping) {
            try {
              unsubscribe.push(
                editor.onChange((editor, context) =>
                  this.contentChange.emit({ editor, ...context }),
                ),
              );
              unsubscribe.push(
                editor.onSelectionChange((editor) =>
                  this.selectionChange.emit({ editor }),
                ),
              );
              unsubscribe.push(
                editor.onFocusChange((editor, context) =>
                  this.focusChange.emit({ editor, ...context }),
                ),
              );
              mountedEditor = editor;
              editor.mount(element);
            } catch (error) {
              unmount();
              throw error;
            }
          }
        });
      },
    });
  }
}
