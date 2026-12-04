import {
  ApplicationRef,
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
  defaultStyleSpecs,
} from "@blocknote/core";
import type { StyleConfig } from "@blocknote/core";
import {
  createAngularStyleSpec,
  NgxBlockNoteComponent,
  type AngularStyleContext,
} from "@r-zubkov/ngx-blocknote";

const flagConfig = { type: "angularFlag", propSchema: "boolean" } as const;
const toneConfig = { type: "angularTone", propSchema: "string" } as const;

@Injectable({ providedIn: "root" })
class StyleViews {
  readonly live = signal(0);
  readonly external = signal(0);
}

@Directive()
abstract class StyleComponent<Config extends StyleConfig>
  implements OnInit, OnDestroy
{
  readonly context = input.required<AngularStyleContext<Config>>();
  private readonly views = inject(StyleViews);

  ngOnInit(): void {
    this.views[this.context().renderMode].update((count) => count + 1);
  }

  ngOnDestroy(): void {
    this.views[this.context().renderMode].update((count) => count - 1);
  }
}

@Component({
  template: `<strong
    data-content-dom
    [attr.data-flag]="context().value"
  ></strong>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class FlagComponent extends StyleComponent<typeof flagConfig> {}

@Component({
  template: `<span data-tone-slot [attr.data-tone]="context().value"></span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ToneComponent extends StyleComponent<typeof toneConfig> {}

function createEditor(environmentInjector: EnvironmentInjector) {
  const angularFlag = createAngularStyleSpec(flagConfig, {
    component: FlagComponent,
    environmentInjector,
  });
  const angularTone = createAngularStyleSpec(toneConfig, {
    component: ToneComponent,
    environmentInjector,
    findContentDOM: (host) => host.querySelector("[data-tone-slot]"),
    parse: (element) =>
      element.matches("mark[data-exported-tone]")
        ? (element.getAttribute("data-exported-tone") ?? undefined)
        : undefined,
    toExternalHTML: ({ value }) => {
      const dom = document.createElement("mark");
      dom.setAttribute("data-exported-tone", value);
      return { dom, contentDOM: dom };
    },
  });
  const schema = BlockNoteSchema.create({
    styleSpecs: { ...defaultStyleSpecs, angularFlag, angularTone },
  });
  return BlockNoteEditor.create({
    schema,
    initialContent: [{ type: "paragraph", content: "before styled after" }],
  });
}

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      (mousedown)="$event.preventDefault()"
      (click)="apply()"
    >
      Apply styles
    </button>
    <button
      type="button"
      (mousedown)="$event.preventDefault()"
      (click)="remove()"
    >
      Remove styles
    </button>
    <button type="button" (click)="roundTrip()">Round-trip HTML</button>
    @if (mounted()) {
      <ngx-blocknote [editor]="editor" />
    }
    <button type="button" (click)="mounted.update(toggle)">Toggle host</button>
    <output data-testid="live-style-views">{{ views.live() }}</output>
    <output data-testid="external-style-views">{{ views.external() }}</output>
    <output data-testid="attached-views">{{ applicationRef.viewCount }}</output>
    <output data-testid="style-export">{{ exported() }}</output>
  `,
})
class StyleFixture {
  protected readonly editor = createEditor(inject(EnvironmentInjector));
  protected readonly applicationRef = inject(ApplicationRef);
  protected readonly views = inject(StyleViews);
  protected readonly exported = signal("");
  protected readonly mounted = signal(true);
  protected readonly toggle = (current: boolean) => !current;

  protected apply(): void {
    this.editor.addStyles({ angularFlag: true, angularTone: "warning" });
  }

  protected remove(): void {
    this.editor.removeStyles({ angularFlag: true, angularTone: "warning" });
  }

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
        throw new Error(`Angular styles failed to round-trip: ${html}`);
      }
    }
    this.exported.set(external);
  }
}

export function bootstrapStyleFixture() {
  return bootstrapApplication(StyleFixture);
}
