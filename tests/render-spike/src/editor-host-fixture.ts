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
import { FormattingToolbarExtension } from "@blocknote/core/extensions";
import {
  injectBlockNoteEditor,
  NgxBlockNoteComponent,
  toBlockNoteSignal,
} from "@r-zubkov/ngx-blocknote";

const schema = BlockNoteSchema.create({
  blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
});

@Component({
  selector: "editor-context-probe",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "{{ editor().document[0]?.id }}",
})
class EditorContextProbe {
  protected readonly editor = injectBlockNoteEditor<
    typeof schema.blockSchema,
    typeof schema.inlineContentSchema,
    typeof schema.styleSchema
  >();
}

@Component({
  selector: "editor-toolbar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="toolbar" aria-label="Formatting">
      <output data-testid="fixed"
        >{{ editor().document[0]?.id }}: {{ fixed() }}</output
      >
      <output data-testid="active">{{ visible() }}</output>
    </div>
  `,
})
class EditorToolbar {
  protected readonly editor = injectBlockNoteEditor<
    typeof schema.blockSchema,
    typeof schema.inlineContentSchema,
    typeof schema.styleSchema
  >();
  protected readonly fixed = toBlockNoteSignal(
    this.editor().getExtension(FormattingToolbarExtension)!.store,
    { selector: (show) => show },
  );
  protected readonly visible = toBlockNoteSignal(
    () => this.editor().getExtension(FormattingToolbarExtension)?.store,
    { selector: (show) => show },
  );
}

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent, EditorContextProbe, EditorToolbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="mounted.set(!mounted())">
      {{ mounted() ? "Remove host" : "Restore host" }}
    </button>
    <button type="button" (click)="useAlternate.set(true)">
      Use alternate
    </button>
    <button type="button" (click)="editOriginal()">Edit original</button>
    @if (showToolbar) {
      <button type="button" (click)="useAlternate.set(false)">
        Use original
      </button>
      <button type="button" (click)="showFormatting(original)">
        Show original formatting
      </button>
      <button type="button" (click)="showFormatting(alternate)">
        Show alternate formatting
      </button>
    }
    <button type="button" (click)="editable.set(true)">Enable editing</button>
    <button type="button" (click)="editable.set(false)">Disable editing</button>
    <button type="button" (click)="editable.set(undefined)">
      Release editable
    </button>
    @if (mounted()) {
      <ngx-blocknote
        [editor]="editor()"
        [editable]="editable()"
        (contentChange)="recordChanges($event.editor, $event.getChanges())"
        (selectionChange)="recordSelection($event.editor)"
        (focusChange)="recordFocus($event.editor, $event.focused, $event.event)"
      >
        @if (showToolbar) {
          <editor-toolbar />
        }
        @if (nestedEditor; as nested) {
          <editor-context-probe data-testid="outer-context" />
          <ngx-blocknote [editor]="nested">
            <editor-context-probe data-testid="inner-context" />
          </ngx-blocknote>
        }
      </ngx-blocknote>
    }
    <output
      data-testid="lifecycle"
      [attr.data-mounts]="mounts()"
      [attr.data-unmounts]="unmounts()"
      [attr.data-order]="order().join(' ')"
    ></output>
    <output
      data-testid="events"
      [attr.data-content]="contentEvents()"
      [attr.data-changes]="changes()"
      [attr.data-selection]="selectionEvents()"
      [attr.data-focus]="focusEvent()"
      [attr.data-original-listeners]="originalListeners()"
      [attr.data-alternate-listeners]="alternateListeners()"
    ></output>
  `,
})
class EditorHostFixture {
  protected readonly showToolbar = new URLSearchParams(location.search).has(
    "toolbar",
  );
  protected readonly mounted = signal(true);
  protected readonly mounts = signal(0);
  protected readonly unmounts = signal(0);
  protected readonly order = signal<string[]>([]);
  protected readonly useAlternate = signal(false);
  protected readonly editable = signal<boolean | undefined>(undefined);
  protected readonly contentEvents = signal(0);
  protected readonly changes = signal("");
  protected readonly selectionEvents = signal(0);
  protected readonly focusEvent = signal("");
  protected readonly originalListeners = signal(0);
  protected readonly alternateListeners = signal(0);
  protected readonly nestedEditor = new URLSearchParams(location.search).has(
    "nested",
  )
    ? BlockNoteEditor.create({
        schema,
        initialContent: [
          { id: "nested", type: "paragraph", content: "Nested" },
        ],
      })
    : undefined;
  protected readonly original = BlockNoteEditor.create({
    schema,
    initialContent: [
      { id: "original", type: "paragraph", content: "Caller-owned content" },
    ],
  });
  protected readonly alternate = BlockNoteEditor.create({
    schema,
    initialContent: [
      { id: "alternate", type: "paragraph", content: "Alternate content" },
    ],
  });
  protected readonly editor = computed(() =>
    this.useAlternate() ? this.alternate : this.original,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.alternate.isEditable = false;
    for (const [name, editor, listeners] of [
      ["original", this.original, this.originalListeners],
      ["alternate", this.alternate, this.alternateListeners],
    ] as const) {
      let hasMounted = false;
      const mount = editor.mount;
      editor.mount = (element) => {
        hasMounted = true;
        mount(element);
      };
      // BlockNote's own extensions also subscribe once mounting starts.
      const track = (unsubscribe: () => void) => {
        if (hasMounted) {
          return unsubscribe;
        }
        listeners.update((count) => count + 1);
        return () => {
          unsubscribe();
          listeners.update((count) => count - 1);
        };
      };
      const onChange = editor.onChange.bind(editor);
      const onSelectionChange = editor.onSelectionChange.bind(editor);
      const onFocusChange = editor.onFocusChange.bind(editor);
      editor.onChange = (...args) => track(onChange(...args));
      editor.onSelectionChange = (...args) => track(onSelectionChange(...args));
      editor.onFocusChange = (...args) => track(onFocusChange(...args));

      destroyRef.onDestroy(
        editor.onMount(() => {
          this.mounts.update((n) => n + 1);
          this.order.update((events) => [...events, `mount-${name}`]);
        }),
      );
      destroyRef.onDestroy(
        editor.onUnmount(() => {
          if (listeners() !== 0) {
            throw new Error("Host listeners must be removed before unmount");
          }
          this.unmounts.update((n) => n + 1);
          this.order.update((events) => [...events, `unmount-${name}`]);
        }),
      );
    }
  }

  protected showFormatting(editor: typeof this.original): void {
    editor.getExtension(FormattingToolbarExtension)!.store.setState(true);
  }

  protected editOriginal(): void {
    this.original.replaceBlocks(this.original.document, [
      { type: "paragraph", content: "Edited while unmounted" },
    ]);
  }

  protected recordChanges(
    editor: typeof this.original,
    changes: ReturnType<
      Parameters<Parameters<typeof this.original.onChange>[0]>[1]["getChanges"]
    >,
  ): void {
    this.assertActiveEditor(editor);
    this.contentEvents.update((count) => count + 1);
    this.changes.set(
      changes.map(({ type, block }) => `${type}:${block.type}`).join(" "),
    );
  }

  protected recordSelection(editor: typeof this.original): void {
    this.assertActiveEditor(editor);
    this.selectionEvents.update((count) => count + 1);
  }

  protected recordFocus(
    editor: typeof this.original,
    focused: boolean,
    event: FocusEvent,
  ): void {
    this.assertActiveEditor(editor);
    this.focusEvent.set(`${focused}:${event.type}`);
  }

  private assertActiveEditor(editor: typeof this.original): void {
    if (editor !== this.editor()) {
      throw new Error("Received an event from the inactive editor");
    }
  }
}

@Component({
  selector: "render-spike-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="mounted.set(!mounted())">
      {{ mounted() ? "Remove host" : "Restore host" }}
    </button>
    @if (mounted()) {
      <ngx-blocknote
        [editor]="editor"
        (contentChange)="lastChange.set($event.getChanges()[0])"
      />
    }
    <output data-testid="document" hidden>{{ documentJson }}</output>
    <output data-testid="last-change">
      {{ lastChange()?.type }}:{{ lastChange()?.block?.type }}
    </output>
  `,
})
class DefaultBlocksFixture {
  protected readonly mounted = signal(true);
  protected readonly lastChange = signal<
    { type: string; block: { type: string } } | undefined
  >(undefined);
  protected readonly editor = BlockNoteEditor.create({
    initialContent: [
      { type: "heading", content: "Mixed document" },
      { type: "paragraph", content: "An ordinary paragraph" },
      { type: "bulletListItem", content: "Bulleted item" },
      { type: "numberedListItem", content: "Numbered item" },
      {
        type: "checkListItem",
        content: "Checked item",
        props: { checked: true },
      },
      { type: "toggleListItem", content: "Toggle item" },
      { type: "quote", content: "Quoted text" },
      { type: "codeBlock", content: "const answer = 42;" },
      {
        type: "table",
        content: { type: "tableContent", rows: [{ cells: ["Left", "Right"] }] },
      },
      { type: "divider" },
      { type: "image" },
      { type: "video" },
      { type: "audio" },
      { type: "file" },
    ],
  });

  protected get documentJson(): string {
    return JSON.stringify(this.editor.document);
  }
}

export function bootstrapEditorHostFixture() {
  return bootstrapApplication(
    new URLSearchParams(location.search).has("default-blocks")
      ? DefaultBlocksFixture
      : EditorHostFixture,
  );
}
