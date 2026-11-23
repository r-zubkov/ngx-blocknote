import {
  ChangeDetectionStrategy,
  Component,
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
    @if (mounted()) {
      <ngx-blocknote [editor]="editor" />
    }
    <output
      data-testid="lifecycle"
      [attr.data-mounts]="mounts()"
      [attr.data-unmounts]="unmounts()"
    ></output>
  `,
})
class EditorHostFixture {
  protected readonly mounted = signal(true);
  protected readonly mounts = signal(0);
  protected readonly unmounts = signal(0);
  protected readonly editor = BlockNoteEditor.create({
    schema: BlockNoteSchema.create({
      blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
    }),
    initialContent: [{ type: "paragraph", content: "Caller-owned content" }],
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(
      this.editor.onMount(() => this.mounts.update((n) => n + 1)),
    );
    destroyRef.onDestroy(
      this.editor.onUnmount(() => this.unmounts.update((n) => n + 1)),
    );
  }
}

export function bootstrapEditorHostFixture() {
  return bootstrapApplication(EditorHostFixture);
}
