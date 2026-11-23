import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
} from "@blocknote/core";
import { NgxBlockNoteComponent } from "ngx-blocknote";

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="mounted.set(!mounted())">
      {{ mounted() ? "Remove host" : "Restore host" }}
    </button>
    <button type="button" (click)="useAlternate.set(true)">
      Use alternate
    </button>
    <button type="button" (click)="editOriginal()">Edit original</button>
    <button type="button" (click)="editable.set(true)">Enable editing</button>
    <button type="button" (click)="editable.set(false)">Disable editing</button>
    <button type="button" (click)="editable.set(undefined)">
      Release editable
    </button>
    @if (mounted()) {
      <ngx-blocknote [editor]="editor()" [editable]="editable()" />
    }
    <output
      data-testid="lifecycle"
      [attr.data-mounts]="mounts()"
      [attr.data-unmounts]="unmounts()"
      [attr.data-order]="order().join(' ')"
    ></output>
  `,
})
class EditorHostFixture {
  protected readonly mounted = signal(true);
  protected readonly mounts = signal(0);
  protected readonly unmounts = signal(0);
  protected readonly order = signal<string[]>([]);
  protected readonly useAlternate = signal(false);
  protected readonly editable = signal<boolean | undefined>(undefined);
  private readonly schema = BlockNoteSchema.create({
    blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
  });
  private readonly original = BlockNoteEditor.create({
    schema: this.schema,
    initialContent: [{ type: "paragraph", content: "Caller-owned content" }],
  });
  private readonly alternate = BlockNoteEditor.create({
    schema: this.schema,
    initialContent: [{ type: "paragraph", content: "Alternate content" }],
  });
  protected readonly editor = computed(() =>
    this.useAlternate() ? this.alternate : this.original,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.alternate.isEditable = false;
    for (const [name, editor] of [
      ["original", this.original],
      ["alternate", this.alternate],
    ] as const) {
      destroyRef.onDestroy(
        editor.onMount(() => {
          this.mounts.update((n) => n + 1);
          this.order.update((events) => [...events, `mount-${name}`]);
        }),
      );
      destroyRef.onDestroy(
        editor.onUnmount(() => {
          this.unmounts.update((n) => n + 1);
          this.order.update((events) => [...events, `unmount-${name}`]);
        }),
      );
    }
  }

  protected editOriginal(): void {
    this.original.replaceBlocks(this.original.document, [
      { type: "paragraph", content: "Edited while unmounted" },
    ]);
  }
}

export function bootstrapEditorHostFixture() {
  return bootstrapApplication(EditorHostFixture);
}
