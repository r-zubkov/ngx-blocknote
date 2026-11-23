import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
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

/** Hosts the currently supplied caller-owned BlockNote editor. */
@Component({
  selector: "ngx-blocknote",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "<div #mountPoint></div>",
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

  private readonly mountPoint =
    viewChild.required<ElementRef<HTMLDivElement>>("mountPoint");

  constructor() {
    const destroyRef = inject(DestroyRef);
    let mountedEditor: BlockNoteEditor<BSchema, ISchema, SSchema> | undefined;

    const unmount = () => {
      const editor = mountedEditor;
      mountedEditor = undefined;
      editor?.unmount();
    };
    destroyRef.onDestroy(unmount);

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
            mountedEditor = editor;
            editor.mount(element);
          }
        });
      },
    });
  }
}
