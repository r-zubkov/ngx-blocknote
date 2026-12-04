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
import type { OnDestroy, OnInit } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultInlineContentSpecs,
} from "@blocknote/core";
import type { CustomInlineContentConfig } from "@blocknote/core";
import {
  createAngularInlineContentSpec,
  NgxBlockNoteComponent,
  type AngularInlineContentContext,
} from "@r-zubkov/ngx-blocknote";

const propSchema = { label: { default: "initial" } } as const;
const atomConfig = {
  type: "angularAtom",
  content: "none",
  propSchema,
} as const;
const plainConfig = {
  type: "angularPlain",
  content: "plain",
  propSchema,
} as const;
const styledConfig = {
  type: "angularStyled",
  content: "styled",
  propSchema,
} as const;

@Injectable({ providedIn: "root" })
class InlineViews {
  readonly live = signal(0);
  readonly external = signal(0);
}

@Directive()
abstract class InlineComponent<Config extends CustomInlineContentConfig>
  implements OnInit, OnDestroy
{
  readonly context = input.required<AngularInlineContentContext<Config>>();
  private readonly views = inject(InlineViews);

  ngOnInit(): void {
    this.views[this.context().renderMode].update((count) => count + 1);
  }

  ngOnDestroy(): void {
    this.views[this.context().renderMode].update((count) => count - 1);
  }

  protected replace(): void {
    const current = this.context();
    if (current.renderMode === "live" && current.getPos() !== undefined) {
      current.updateInlineContent({
        ...current.inlineContent,
        props: { ...current.inlineContent.props, label: "updated" },
      });
    }
  }
}

const controls = `
  @if (context().renderMode === 'live') {
    <button type="button" contenteditable="false" (click)="replace()">
      {{ context().inlineContent.props.label }}
    </button>
  }
`;

@Component({
  template: controls,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class AtomComponent extends InlineComponent<typeof atomConfig> {}

@Component({
  template: controls + `<span data-inline-slot></span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class PlainComponent extends InlineComponent<typeof plainConfig> {}

@Component({
  template: controls + `<span data-content-dom></span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class StyledComponent extends InlineComponent<typeof styledConfig> {}

function createEditor(environmentInjector: EnvironmentInjector) {
  const angularAtom = createAngularInlineContentSpec(atomConfig, {
    component: AtomComponent,
    environmentInjector,
    parse: (element) =>
      element.matches("[data-exported-atom]")
        ? { label: element.getAttribute("data-exported-atom") ?? "" }
        : undefined,
    toExternalHTML: ({ inlineContent }) => {
      const dom = document.createElement("span");
      dom.setAttribute("data-exported-atom", inlineContent.props.label);
      return { dom };
    },
  });
  const angularPlain = createAngularInlineContentSpec(plainConfig, {
    component: PlainComponent,
    environmentInjector,
    findContentDOM: (host) => host.querySelector("[data-inline-slot]"),
  });
  const angularStyled = createAngularInlineContentSpec(styledConfig, {
    component: StyledComponent,
    environmentInjector,
    toExternalHTML: () => undefined,
  });
  const schema = BlockNoteSchema.create({
    inlineContentSpecs: {
      ...defaultInlineContentSpecs,
      angularAtom,
      angularPlain,
      angularStyled,
    },
  });
  return BlockNoteEditor.create({
    schema,
    initialContent: [
      {
        type: "paragraph",
        content: ["before ", { type: "angularAtom" }, " after"],
      },
      {
        type: "paragraph",
        content: [
          "before ",
          { type: "angularPlain", content: "plain" },
          " after",
        ],
      },
      {
        type: "paragraph",
        content: [
          "before ",
          {
            type: "angularStyled",
            content: [{ type: "text", text: "styled", styles: { bold: true } }],
          },
          " after",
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
    <button type="button" (click)="roundTrip()">Round-trip HTML</button>
    <button type="button" (click)="removeInlineContent()">
      Remove inline content
    </button>
    <ngx-blocknote [editor]="editor" />
    <output data-testid="live-views">{{ views.live() }}</output>
    <output data-testid="external-views">{{ views.external() }}</output>
    <output data-testid="round-trip">{{ result() }}</output>
  `,
})
class InlineContentFixture {
  protected readonly editor = createEditor(inject(EnvironmentInjector));
  protected readonly views = inject(InlineViews);
  protected readonly result = signal("");

  protected roundTrip(): void {
    const expected = JSON.stringify(
      this.editor.document.map(({ content }) => content),
    );
    const full = this.editor.blocksToFullHTML();
    const external = this.editor.blocksToHTMLLossy();
    for (const html of [full, external]) {
      const content = this.editor
        .tryParseHTMLToBlocks(html)
        .map((block) => block.content);
      if (JSON.stringify(content) !== expected) {
        throw new Error(`Inline content failed to round-trip: ${html}`);
      }
    }
    this.result.set(external);
  }

  protected removeInlineContent(): void {
    for (const block of this.editor.document) {
      this.editor.updateBlock(block.id, { content: "removed" });
    }
  }
}

export function bootstrapInlineContentFixture() {
  return bootstrapApplication(InlineContentFixture);
}
