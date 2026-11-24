import {
  AfterViewInit,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  OnDestroy,
  ViewChild,
  createComponent,
  inject,
  input,
  signal,
} from "@angular/core";
import {
  bootstrapApplication,
  provideClientHydration,
} from "@angular/platform-browser";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  createBlockSpec,
  defaultBlockSpecs,
} from "@blocknote/core";

type AlertTone = "info" | "warning";
type RenderMode = "live" | "external";

@Injectable({ providedIn: "root" })
class RenderSpikeCounters {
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
      [attr.data-instance]="instanceId()"
      [attr.data-render-mode]="renderMode()"
      [attr.data-tone]="tone()"
    >
      <strong>{{ tone() === "warning" ? "Warning" : "Info" }}</strong>
      <span data-content-dom></span>
    </div>
  `,
})
class RenderSpikeAlertComponent {
  readonly instanceId = input.required<number>();
  readonly renderMode = input.required<RenderMode>();
  readonly tone = input.required<AlertTone>();
}

interface AngularView {
  readonly componentRef: ComponentRef<RenderSpikeAlertComponent>;
  readonly contentDOM: HTMLElement;
  readonly dom: HTMLElement;
  readonly destroy: () => void;
}

function createAngularView(
  environmentInjector: EnvironmentInjector,
  counters: RenderSpikeCounters,
  instanceId: number,
  mode: RenderMode,
  tone: AlertTone,
): AngularView {
  const applicationRef = environmentInjector.get(ApplicationRef);
  const hostElement = document.createElement("render-spike-alert");
  const componentRef = createComponent(RenderSpikeAlertComponent, {
    environmentInjector,
    hostElement,
  });

  applicationRef.attachView(componentRef.hostView);
  componentRef.setInput("instanceId", instanceId);
  componentRef.setInput("renderMode", mode);
  componentRef.setInput("tone", tone);
  componentRef.changeDetectorRef.detectChanges();

  const contentDOM =
    hostElement.querySelector<HTMLElement>("[data-content-dom]");
  if (contentDOM === null) {
    applicationRef.detachView(componentRef.hostView);
    componentRef.destroy();
    throw new Error(
      "The Angular renderer did not create its contentDOM synchronously.",
    );
  }

  counters.markCreated(mode);
  let destroyed = false;
  componentRef.onDestroy(() => counters.markDestroyed(mode));

  return {
    componentRef,
    contentDOM,
    dom: hostElement,
    destroy: () => {
      if (destroyed) {
        return;
      }

      destroyed = true;
      applicationRef.detachView(componentRef.hostView);
      componentRef.destroy();
    },
  };
}

function createAngularAlertSpec(
  environmentInjector: EnvironmentInjector,
  counters: RenderSpikeCounters,
) {
  let nextInstanceId = 1;

  return createBlockSpec(
    {
      type: "angularAlert",
      propSchema: {
        tone: {
          default: "info",
          values: ["info", "warning"] as const,
        },
      },
      content: "inline",
    },
    {
      render(block, editor) {
        const view = createAngularView(
          environmentInjector,
          counters,
          nextInstanceId++,
          "live",
          block.props.tone,
        );

        return {
          dom: view.dom,
          contentDOM: view.contentDOM,
          destroy: view.destroy,
          update: () => {
            const currentBlock = editor.getBlock(block.id);
            if (currentBlock?.type !== "angularAlert") {
              return false;
            }

            view.componentRef.setInput("tone", currentBlock.props.tone);
            view.componentRef.changeDetectorRef.detectChanges();
            counters.markUpdated();
            return true;
          },
        };
      },
      toExternalHTML(block) {
        const view = createAngularView(
          environmentInjector,
          counters,
          nextInstanceId++,
          "external",
          block.props.tone,
        );

        // External HTML serialization is synchronous. The rendered DOM remains
        // usable after the Angular view has released all of its resources.
        view.destroy();
        return { dom: view.dom, contentDOM: view.contentDOM };
      },
    },
  )();
}

function createSpikeEditor(
  environmentInjector: EnvironmentInjector,
  counters: RenderSpikeCounters,
) {
  const angularAlert = createAngularAlertSpec(environmentInjector, counters);
  const schema = BlockNoteSchema.create({
    blockSpecs: { ...defaultBlockSpecs, angularAlert },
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
        (click)="updateAlert()"
        [disabled]="alertId === undefined"
      >
        Update
      </button>
      <button
        type="button"
        (click)="exportAlert()"
        [disabled]="alertId === undefined"
      >
        Export
      </button>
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

  private readonly editor = createSpikeEditor(
    inject(EnvironmentInjector),
    this.counters,
  );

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

    const [inserted] = this.editor.insertBlocks(
      [
        {
          type: "angularAlert",
          props: { tone: "info" },
          content: "Angular content",
        },
      ],
      firstBlock,
      "after",
    );
    if (inserted === undefined) {
      throw new Error("BlockNote did not return the inserted spike block.");
    }

    this.alertId = inserted.id;
  }

  protected updateAlert(): void {
    if (this.alertId === undefined) {
      return;
    }

    this.editor.updateBlock(this.alertId, { props: { tone: "warning" } });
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

    this.externalHTML.set(this.editor.blocksToHTMLLossy([block]));
  }

  protected removeAlert(): void {
    if (this.alertId === undefined) {
      return;
    }

    this.editor.removeBlocks([this.alertId]);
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
    : new URLSearchParams(location.search).has("editor-host")
      ? import("./editor-host-fixture").then(({ bootstrapEditorHostFixture }) =>
          bootstrapEditorHostFixture(),
        )
      : bootstrapApplication(RenderSpikeRootComponent);

app.catch((error: unknown) => {
  console.error(error);
});
