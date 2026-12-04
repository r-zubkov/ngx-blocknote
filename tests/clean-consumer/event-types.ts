import type {
  EnvironmentInjector,
  InputSignal,
  OutputEmitterRef,
  Signal,
} from "@angular/core";
import {
  BlockNoteSchema,
  createInlineContentSpec,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  defaultStyleSpecs,
  type StyleConfig,
} from "@blocknote/core";
import {
  createAngularBlockSpec,
  createAngularInlineContentSpec,
  createAngularStyleSpec,
  injectBlockNoteEditor,
  NgxBlockNoteEditor,
} from "@r-zubkov/ngx-blocknote";
import type {
  AngularBlockContext,
  AngularInlineContentContext,
  AngularStyleContext,
  NgxBlockNoteChangeEvent,
  NgxBlockNoteComponent,
  NgxBlockNoteEditorOptions,
  NgxBlockNoteFocusChangeEvent,
  NgxBlockNoteSelectionChangeEvent,
  PartialBlock,
} from "@r-zubkov/ngx-blocknote";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Assert<T extends true> = T;
type Payload<T> = T extends OutputEmitterRef<infer Event> ? Event : never;

export const defaultEditor = NgxBlockNoteEditor.create();
const schema = BlockNoteSchema.create({
  blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
  inlineContentSpecs: {
    ...defaultInlineContentSpecs,
    mention: createInlineContentSpec(
      { type: "mention", propSchema: {}, content: "none" },
      { render: () => ({ dom: document.createElement("span") }) },
    ),
  },
  styleSpecs: { bold: defaultStyleSpecs.bold },
});
type B = typeof schema.blockSchema;
type I = typeof schema.inlineContentSchema;
type S = typeof schema.styleSchema;

const initialContent: PartialBlock<B, I, S>[] = [
  { type: "paragraph", content: [{ type: "mention", props: {} }] },
];
const options = { schema, initialContent } satisfies Partial<
  NgxBlockNoteEditorOptions<B, I, S>
>;
export const customEditor = NgxBlockNoteEditor.create(options);

type CustomHost = NgxBlockNoteComponent<B, I, S>;
type DefaultChange = Payload<NgxBlockNoteComponent["contentChange"]>;
type CustomChange = Payload<CustomHost["contentChange"]>;
type CustomSelection = Payload<CustomHost["selectionChange"]>;
type CustomFocus = Payload<CustomHost["focusChange"]>;
type UpstreamChange = Parameters<
  Parameters<typeof customEditor.onChange>[0]
>[1];

export type EventTypeChecks = [
  Assert<Equal<DefaultChange["editor"], typeof defaultEditor>>,
  Assert<Equal<CustomChange, NgxBlockNoteChangeEvent<B, I, S>>>,
  Assert<Equal<CustomSelection, NgxBlockNoteSelectionChangeEvent<B, I, S>>>,
  Assert<Equal<CustomFocus, NgxBlockNoteFocusChangeEvent<B, I, S>>>,
  Assert<Equal<CustomChange["editor"], typeof customEditor>>,
  Assert<Equal<CustomSelection["editor"], typeof customEditor>>,
  Assert<Equal<CustomFocus["editor"], typeof customEditor>>,
  Assert<Equal<CustomChange["getChanges"], UpstreamChange["getChanges"]>>,
  Assert<Equal<CustomFocus["focused"], boolean>>,
  Assert<Equal<CustomFocus["event"], FocusEvent>>,
];

export function readEditorContexts() {
  const defaultContext = injectBlockNoteEditor();
  const customContext = injectBlockNoteEditor<B, I, S>();
  return { defaultContext, customContext };
}

type EditorContexts = ReturnType<typeof readEditorContexts>;
export type EditorContextTypeChecks = [
  Assert<Equal<EditorContexts["defaultContext"], Signal<typeof defaultEditor>>>,
  Assert<Equal<EditorContexts["customContext"], Signal<typeof customEditor>>>,
];

const calloutConfig = {
  type: "callout",
  propSchema: { tone: { default: "info", values: ["info", "warning"] } },
  content: "inline",
} as const;

type CalloutContext = AngularBlockContext<
  typeof calloutConfig,
  B & { callout: typeof calloutConfig },
  I,
  S
>;

declare class CalloutComponent {
  readonly context: InputSignal<CalloutContext>;
}

export function buildCalloutSchema(environmentInjector: EnvironmentInjector) {
  const callout = createAngularBlockSpec(calloutConfig, {
    component: CalloutComponent,
    environmentInjector,
    toExternalHTML: ({ editor }) => {
      const typedEditor: CalloutContext["editor"] = editor;
      void typedEditor;
      return undefined;
    },
  });
  return BlockNoteSchema.create({
    blockSpecs: { paragraph: defaultBlockSpecs.paragraph, callout },
  });
}

export type CalloutTypeChecks = [
  Assert<Equal<CalloutContext["block"]["props"]["tone"], "info" | "warning">>,
  Assert<
    Equal<
      ReturnType<typeof buildCalloutSchema>["blockSchema"]["callout"]["type"],
      "callout"
    >
  >,
];

const mentionConfig = {
  type: "angularMention",
  propSchema: { kind: { default: "user", values: ["user", "team"] } },
  content: "styled",
} as const;

type MentionContext = AngularInlineContentContext<
  typeof mentionConfig,
  B,
  I & { angularMention: typeof mentionConfig },
  S
>;
type LiveMentionContext = Extract<MentionContext, { renderMode: "live" }>;
type MentionReplacement = Parameters<
  LiveMentionContext["updateInlineContent"]
>[0];

declare class MentionComponent {
  readonly context: InputSignal<MentionContext>;
}

export function buildMentionSchema(environmentInjector: EnvironmentInjector) {
  const angularMention = createAngularInlineContentSpec(mentionConfig, {
    component: MentionComponent,
    environmentInjector,
  });
  return BlockNoteSchema.create({
    blockSpecs: { paragraph: defaultBlockSpecs.paragraph },
    inlineContentSpecs: { ...defaultInlineContentSpecs, angularMention },
    styleSpecs: { bold: defaultStyleSpecs.bold },
  });
}

export type MentionTypeChecks = [
  Assert<
    Equal<MentionContext["inlineContent"]["props"]["kind"], "user" | "team">
  >,
  Assert<Equal<MentionReplacement["type"], "angularMention">>,
  Assert<
    Equal<
      keyof MentionContext["inlineContent"]["content"][number]["styles"],
      "bold"
    >
  >,
  Assert<
    Equal<
      ReturnType<
        typeof buildMentionSchema
      >["inlineContentSchema"]["angularMention"],
      typeof mentionConfig
    >
  >,
];

const toneConfig = { type: "tone", propSchema: "string" } as const;
const accentConfig = { type: "accent", propSchema: "boolean" } as const;
type ToneContext = AngularStyleContext<typeof toneConfig, B, I, S>;
type AccentContext = AngularStyleContext<typeof accentConfig, B, I, S>;

declare class ToneComponent {
  readonly context: InputSignal<ToneContext>;
}

declare class AccentComponent {
  readonly context: InputSignal<AccentContext>;
}

export function buildStyleSchema(environmentInjector: EnvironmentInjector) {
  const tone = createAngularStyleSpec(toneConfig, {
    component: ToneComponent,
    environmentInjector,
    toExternalHTML: ({ editor, value }) => {
      const typedEditor: typeof customEditor = editor;
      const styleValue: string = value;
      void [typedEditor, styleValue];
      return undefined;
    },
  });
  const accent = createAngularStyleSpec(accentConfig, {
    component: AccentComponent,
    environmentInjector,
    parse: (element) => (element.matches("em[data-accent]") ? true : undefined),
  });
  return BlockNoteSchema.create({ styleSpecs: { tone, accent } });
}

export type StyleTypeChecks = [
  Assert<Equal<ToneContext["editor"], typeof customEditor>>,
  Assert<Equal<ToneContext["value"], string>>,
  Assert<Equal<AccentContext["value"], true>>,
  Assert<Equal<AngularStyleContext<StyleConfig>["value"], true | string>>,
  Assert<
    Equal<
      ReturnType<typeof buildStyleSchema>["styleSchema"]["tone"],
      typeof toneConfig
    >
  >,
  Assert<
    Equal<
      ReturnType<typeof buildStyleSchema>["styleSchema"]["accent"],
      typeof accentConfig
    >
  >,
];
