import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  OnChanges,
  OnDestroy,
  OnInit,
  ViewChild,
  DestroyRef,
  inject,
  input,
  signal,
} from "@angular/core";
import {
  bootstrapApplication,
  provideClientHydration,
} from "@angular/platform-browser";
import {
  createAngularBlockSpec,
  type AngularBlockContext,
} from "@r-zubkov/ngx-blocknote";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
} from "@blocknote/core";

const alertConfig = {
  type: "angularAlert",
  propSchema: { tone: { default: "info", values: ["info", "warning"] } },
  content: "inline",
} as const;

const badgeConfig = {
  type: "angularBadge",
  propSchema: { label: { default: "Badge" } },
  content: "none",
} as const;
type RenderMode = "live" | "external";

@Injectable({ providedIn: "root" })
class RenderSpikeCounters {
  readonly badges = signal(0);
  readonly liveCreated = signal(0);
  readonly liveDestroyed = signal(0);
  readonly liveUpdated = signal(0);
  readonly externalCreated = signal(0);
  readonly externalDestroyed = signal(0);

  markCreated(mode: RenderMode): void {
    if (mode === "live") {
      this.liveCreated.update((value) => value + 1);
    } else {
      this.externalCreated.update((value) => value + 1);
    }
  }

  markDestroyed(mode: RenderMode): void {
    if (mode === "live") {
      this.liveDestroyed.update((value) => value + 1);
    } else {
      this.externalDestroyed.update((value) => value + 1);
    }
  }

  markUpdated(): void {
    this.liveUpdated.update((value) => value + 1);
  }
}

@Component({
  selector: "render-spike-alert",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="angular-spike"
      [attr.data-instance]="instanceId"
      [attr.data-render-mode]="renderMode()"
      [attr.data-tone]="tone()"
    >
      @if (context(); as current) {
        @if (current.renderMode === "live") {
          <button
            type="button"
            contenteditable="false"
            (click)="current.updateBlock({ props: { tone: 'warning' } })"
          >
            Update tone
          </button>
        }
      }
      <span data-content-dom></span>
    </div>
  `,
})
class RenderSpikeAlertComponent implements OnInit, OnChanges, OnDestroy {
  readonly context = input.required<AngularBlockContext<typeof alertConfig>>();
  protected readonly instanceId = ++nextInstanceId;
  protected readonly tone = () => this.context().block.props.tone;
  protected readonly renderMode = () => this.context().renderMode;
  private readonly counters = inject(RenderSpikeCounters);

  ngOnInit(): void {
    const mode = this.renderMode();
    this.counters.markCreated(mode);
  }

  ngOnChanges(): void {
    if (this.renderMode() === "live" && this.tone() === "warning") {
      this.counters.markUpdated();
    }
  }

  ngOnDestroy(): void {
    this.counters.markDestroyed(this.renderMode());
  }
}

let nextInstanceId = 0;

@Component({
  selector: "render-spike-badge",
  template: `<span data-badge>{{ context().block.props.label }}</span>`,
})
class RenderSpikeBadgeComponent {
  readonly context = input.required<AngularBlockContext<typeof badgeConfig>>();

  constructor() {
    const counters = inject(RenderSpikeCounters);
    counters.badges.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() =>
      counters.badges.update((count) => count - 1),
    );
  }
}

function createSpikeEditor(environmentInjector: EnvironmentInjector) {
  const angularAlert = createAngularBlockSpec(alertConfig, {
    component: RenderSpikeAlertComponent,
    environmentInjector,
    parse: (el) =>
      el.matches("aside[data-alert]") ? { tone: "warning" } : undefined,
  });
  const angularBadge = createAngularBlockSpec(badgeConfig, {
    component: RenderSpikeBadgeComponent,
    environmentInjector,
    toExternalHTML: ({ block }) => {
      const dom = document.createElement("span");
      dom.setAttribute("data-exported-badge", block.props.label);
      return { dom };
    },
  });
  const schema = BlockNoteSchema.create({
    blockSpecs: { ...defaultBlockSpecs, angularAlert, angularBadge },
  });

  return BlockNoteEditor.create({
    schema,
    initialContent: [{ type: "paragraph", content: "Spike host" }],
  });
}

@Component({
  selector: "render-spike-root",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      font-family: sans-serif;
      margin: 1rem;
    }

    .controls {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .editor-host {
      border: 1px solid #aaa;
      min-height: 6rem;
      padding: 0.5rem;
    }

    .angular-spike {
      border-inline-start: 0.25rem solid currentColor;
      display: flex;
      gap: 0.5rem;
      padding-inline-start: 0.5rem;
    }
  `,
  template: `
    <div class="controls">
      <button type="button" (click)="insertAlert()" [disabled]="!ready()">
        Insert
      </button>
      <button
        type="button"
        (click)="exportAlert()"
        [disabled]="alertId === undefined"
      >
        Export
      </button>
      <button type="button" (click)="selectBlocks()">Select blocks</button>
      <button
        type="button"
        (click)="removeAlert()"
        [disabled]="alertId === undefined"
      >
        Remove
      </button>
    </div>

    <div #editorHost class="editor-host"></div>

    <output
      data-testid="metrics"
      [attr.data-badges]="counters.badges()"
      [attr.data-ready]="ready()"
      [attr.data-element-renderer-null]="elementRendererIsNull()"
      [attr.data-live-created]="counters.liveCreated()"
      [attr.data-live-destroyed]="counters.liveDestroyed()"
      [attr.data-live-updated]="counters.liveUpdated()"
      [attr.data-external-created]="counters.externalCreated()"
      [attr.data-external-destroyed]="counters.externalDestroyed()"
    ></output>
    <output data-testid="external-html">{{ externalHTML() }}</output>
  `,
})
class RenderSpikeRootComponent implements AfterViewInit, OnDestroy {
  @ViewChild("editorHost", { static: true })
  private readonly editorHost!: ElementRef<HTMLElement>;

  protected readonly counters = inject(RenderSpikeCounters);
  protected readonly elementRendererIsNull = signal(false);
  protected readonly externalHTML = signal("");
  protected readonly ready = signal(false);
  protected alertId: string | undefined;

  private readonly editor = createSpikeEditor(inject(EnvironmentInjector));
  private badgeId: string | undefined;

  ngAfterViewInit(): void {
    this.editor.mount(this.editorHost.nativeElement);
    this.elementRendererIsNull.set(this.editor.elementRenderer === null);
    this.ready.set(true);
  }

  ngOnDestroy(): void {
    this.editor.unmount();
  }

  protected insertAlert(): void {
    if (this.alertId !== undefined) {
      return;
    }

    const [firstBlock] = this.editor.document;
    if (firstBlock === undefined) {
      throw new Error("The spike editor is missing its initial block.");
    }

    const [parsed] = this.editor.tryParseHTMLToBlocks(
      "<aside data-alert>Angular content</aside>",
    );
    if (parsed?.type !== "angularAlert" || parsed.props.tone !== "warning") {
      throw new Error("The Angular block parser did not restore the alert.");
    }
    const [inserted, badge] = this.editor.insertBlocks(
      [
        {
          type: "angularAlert",
          props: { tone: "info" },
          content: parsed.content,
        },
        { type: "angularBadge" },
        { type: "paragraph", content: "End of selection" },
      ],
      firstBlock,
      "after",
    );
    if (!inserted || !badge) {
      throw new Error("BlockNote did not return the inserted spike block.");
    }

    this.alertId = inserted.id;
    this.badgeId = badge.id;
  }

  protected exportAlert(): void {
    if (this.alertId === undefined) {
      return;
    }

    const block = this.editor.getBlock(this.alertId);
    if (block === undefined) {
      throw new Error(
        "The spike block is missing before external HTML export.",
      );
    }

    const html = this.editor.blocksToHTMLLossy();
    const parsed = this.editor
      .tryParseHTMLToBlocks(this.editor.blocksToFullHTML())
      .find(({ type }) => type === "angularAlert");
    if (
      parsed?.type !== "angularAlert" ||
      parsed.props.tone !== "warning" ||
      JSON.stringify(parsed.content) !== JSON.stringify(block.content)
    ) {
      throw new Error("The serialized Angular block did not round-trip.");
    }
    this.externalHTML.set(html);
  }

  protected selectBlocks(): void {
    const [firstBlock] = this.editor.document;
    const lastBlock = this.editor.document.at(-1);
    if (firstBlock && lastBlock) {
      this.editor.setSelection(firstBlock, lastBlock);
    }
  }

  protected removeAlert(): void {
    if (this.alertId === undefined || this.badgeId === undefined) {
      return;
    }

    this.editor.removeBlocks([this.alertId, this.badgeId]);
    this.badgeId = undefined;
    this.alertId = undefined;
  }
}

const app =
  location.pathname === "/hydration"
    ? import("./hydration-fixture").then(({ HydrationFixture }) =>
        bootstrapApplication(HydrationFixture, {
          providers: [provideClientHydration()],
        }),
      )
    : new URLSearchParams(location.search).has("benchmark")
      ? import("./benchmark-fixture").then(({ BenchmarkFixture }) =>
          bootstrapApplication(BenchmarkFixture),
        )
      : new URLSearchParams(location.search).has("editor-host")
        ? import("./editor-host-fixture").then(
            ({ bootstrapEditorHostFixture }) => bootstrapEditorHostFixture(),
          )
        : new URLSearchParams(location.search).has("inline-content")
          ? import("./inline-content-fixture").then(
              ({ bootstrapInlineContentFixture }) =>
                bootstrapInlineContentFixture(),
            )
          : new URLSearchParams(location.search).has("style")
            ? import("./style-fixture").then(({ bootstrapStyleFixture }) =>
                bootstrapStyleFixture(),
              )
            : new URLSearchParams(location.search).has("frame")
              ? import("./frame-fixture").then(({ bootstrapFrameFixture }) =>
                  bootstrapFrameFixture(),
                )
              : bootstrapApplication(RenderSpikeRootComponent);

app.catch((error: unknown) => {
  console.error(error);
});
