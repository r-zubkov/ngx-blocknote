import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  NgZone,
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

/** Mounts a caller-owned BlockNote editor for the lifetime of this host. */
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

  private readonly mountPoint =
    viewChild.required<ElementRef<HTMLDivElement>>("mountPoint");

  constructor() {
    const destroyRef = inject(DestroyRef);
    const zone = inject(NgZone);

    afterNextRender({
      mixedReadWrite: () => {
        const editor = this.editor();
        const element = this.mountPoint().nativeElement;

        destroyRef.onDestroy(() =>
          zone.runOutsideAngular(() => editor.unmount()),
        );
        zone.runOutsideAngular(() => editor.mount(element));
      },
    });
  }
}
