import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  signal,
} from "@angular/core";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  createBlockSpec,
  defaultBlockSpecs,
} from "@blocknote/core";
import {
  type AngularBlockContext,
  createAngularBlockSpec,
  NgxBlockNoteComponent,
} from "@r-zubkov/ngx-blocknote";

const config = { type: "sample", propSchema: {}, content: "inline" } as const;

@Component({
  selector: "benchmark-block",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "<div data-content-dom></div>",
})
class BenchmarkBlock {
  readonly context = input.required<AngularBlockContext<typeof config>>();
}

function createEditor(
  mode: string | null,
  environmentInjector: EnvironmentInjector,
) {
  const sample =
    mode === "angular"
      ? createAngularBlockSpec(config, {
          component: BenchmarkBlock,
          environmentInjector,
        })
      : createBlockSpec(config, {
          render() {
            const dom = document.createElement("div");
            const contentDOM = document.createElement("div");
            contentDOM.setAttribute("data-content-dom", "");
            dom.append(contentDOM);
            return { dom, contentDOM };
          },
        })();
  const schema = BlockNoteSchema.create({
    blockSpecs: { paragraph: defaultBlockSpecs.paragraph, sample },
  });
  const type = mode === "angular" || mode === "dom" ? "sample" : "paragraph";
  return BlockNoteEditor.create({
    schema,
    initialContent: Array.from({ length: 500 }, (_, index) => ({
      type,
      content: `Paragraph ${index + 1}`,
    })),
  });
}

@Component({
  selector: "benchmark-direct",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "",
})
class DirectMount {
  readonly editor = input.required<ReturnType<typeof createEditor>>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const editor = this.editor();
      editor.mount(element.nativeElement);
      destroyRef.onDestroy(() => editor.unmount());
    });
  }
}

@Component({
  selector: "render-spike-root",
  imports: [DirectMount, NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="mounted.set(true)">Mount</button>
    @if (mounted()) {
      @if (mode === "direct") {
        <benchmark-direct [editor]="editor" />
      } @else {
        <ngx-blocknote [editor]="editor" />
      }
    }
  `,
})
export class BenchmarkFixture {
  protected readonly mode = new URLSearchParams(location.search).get(
    "benchmark",
  );
  protected readonly editor = createEditor(
    this.mode,
    inject(EnvironmentInjector),
  );
  protected readonly mounted = signal(false);
}
