import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  EnvironmentInjector,
  Injectable,
  inject,
  input,
  signal,
} from "@angular/core";
import type { OnInit, OnDestroy } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
} from "@blocknote/core";
import {
  createAngularBlockSpec,
  NgxBlockNoteComponent,
  type AngularBlockContext,
} from "@r-zubkov/ngx-blocknote";

const layoutConfig = {
  type: "angularLayout",
  layoutOnly: true,
  content: "none",
  propSchema: { label: { default: "Layout" } },
} as const;

const framedConfig = {
  type: "angularFramed",
  content: "inline",
  propSchema: { label: { default: "Frame" } },
} as const;

@Injectable({ providedIn: "root" })
class FrameViews {
  readonly live = signal(0);
  readonly external = signal(0);
}

@Directive()
abstract class CountedView implements OnInit, OnDestroy {
  abstract readonly context: () => { readonly renderMode: "live" | "external" };
  private readonly views = inject(FrameViews);

  ngOnInit(): void {
    this.views[this.context().renderMode].update((count) => count + 1);
  }

  ngOnDestroy(): void {
    this.views[this.context().renderMode].update((count) => count - 1);
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (context(); as current) {
      @if (current.renderMode === "live") {
        <button
          type="button"
          contenteditable="false"
          (click)="current.updateBlock({ props: { label: 'Updated layout' } })"
        >
          {{ current.block.props.label }}
        </button>
      }
    }
    <section data-layout-children></section>
  `,
})
class LayoutComponent extends CountedView {
  readonly context = input.required<AngularBlockContext<typeof layoutConfig>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header contenteditable="false">{{ context().block.props.label }}</header>
    <section data-frame-slot></section>
  `,
})
class FrameComponent extends CountedView {
  readonly context = input.required<AngularBlockContext<typeof framedConfig>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div data-content-dom></div>`,
})
class ContentComponent extends CountedView {
  readonly context = input.required<AngularBlockContext<typeof framedConfig>>();
}

function createEditor(environmentInjector: EnvironmentInjector) {
  const angularLayout = createAngularBlockSpec(layoutConfig, {
    component: LayoutComponent,
    environmentInjector,
    findFrameSlot: (host) => host.querySelector("[data-layout-children]"),
  });
  const angularFramed = createAngularBlockSpec(framedConfig, {
    component: ContentComponent,
    environmentInjector,
    frame: { component: FrameComponent },
    toExternalHTML: () => undefined,
  });
  const schema = BlockNoteSchema.create({
    blockSpecs: {
      paragraph: defaultBlockSpecs.paragraph,
      angularLayout,
      angularFramed,
    },
  });

  return BlockNoteEditor.create({
    schema,
    initialContent: [
      {
        id: "layout",
        type: "angularLayout",
        children: [
          {
            id: "framed",
            type: "angularFramed",
            content: "Title",
            children: [
              { id: "first", type: "paragraph", content: "First" },
              { id: "second", type: "paragraph", content: "Second" },
            ],
          },
        ],
      },
    ],
  });
}

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="editor.moveBlocksUp('second')">
      Move second
    </button>
    <button
      type="button"
      (click)="
        editor.updateBlock('framed', { props: { label: 'Updated frame' } })
      "
    >
      Update frame
    </button>
    <button type="button" (click)="editable.set(!editable())">
      Toggle editing
    </button>
    <button type="button" (click)="exportBlocks()">Export</button>
    <button type="button" (click)="mounted.set(!mounted())">Toggle host</button>
    <button type="button" (click)="editor.removeBlocks(['layout'])">
      Remove layout
    </button>
    @if (mounted()) {
      <ngx-blocknote [editor]="editor" [editable]="editable()" />
    }
    <output data-testid="live-views">{{ views.live() }}</output>
    <output data-testid="external-views">{{ views.external() }}</output>
    <output data-testid="exported">{{ exported() }}</output>
  `,
})
class FrameFixture {
  protected readonly editor = createEditor(inject(EnvironmentInjector));
  protected readonly views = inject(FrameViews);
  protected readonly mounted = signal(true);
  protected readonly editable = signal(true);
  protected readonly exported = signal("");

  protected exportBlocks(): void {
    const full = this.editor.blocksToFullHTML();
    const [layout] = this.editor.tryParseHTMLToBlocks(full);
    if (
      layout?.type !== "angularLayout" ||
      layout.props.label !== "Updated layout" ||
      layout.children[0]?.type !== "angularFramed" ||
      layout.children[0].props.label !== "Updated frame" ||
      layout.children[0].children.map(({ id }) => id).join(",") !==
        "second,first"
    ) {
      throw new Error("The nested Angular frame did not round-trip.");
    }
    this.exported.set(this.editor.blocksToHTMLLossy());
  }
}

export function bootstrapFrameFixture() {
  return bootstrapApplication(FrameFixture);
}
