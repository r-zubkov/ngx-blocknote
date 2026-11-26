import { isPlatformBrowser } from "@angular/common";
import { DOCUMENT, PLATFORM_ID } from "@angular/core";
import type { EnvironmentInjector, InputSignal, Type } from "@angular/core";
import { createBlockSpec } from "@blocknote/core";
import type {
  Block,
  BlockConfig,
  BlockFromConfig,
  BlockImplementation,
  BlockNoteEditor,
  BlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentSchema,
  PartialBlockFromConfig,
  PropSchema,
  StyleSchema,
} from "@blocknote/core";
import { createAngularView } from "./angular-view-renderer";

type ContentMode = "inline" | "plain" | "none";
type AngularBlockConfig = BlockConfig<string, PropSchema, ContentMode>;

export type AngularBlockContext<
  Config extends AngularBlockConfig,
  B extends BlockSchema = Record<Config["type"], Config>,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> = Readonly<{
  block: Omit<BlockFromConfig<Config, I, S>, "children"> &
    Pick<Block<B, I, S>, "children">;
  editor: BlockNoteEditor<B, I, S>;
}> &
  (
    | Readonly<{
        renderMode: "live";
        updateBlock: (
          update: Pick<
            PartialBlockFromConfig<Config, I, S>,
            "props" | "content"
          >,
        ) => void;
      }>
    | Readonly<{ renderMode: "external" }>
  );

export interface AngularBlockFrameOptions<
  Config extends AngularBlockConfig,
  B extends BlockSchema = Record<Config["type"], Config>,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> {
  readonly component: Type<{
    readonly context: InputSignal<AngularBlockContext<Config, B, I, S>>;
  }>;
  /** Resolves a stable descendant for the block and its children. Defaults to `[data-frame-slot]`. */
  readonly findFrameSlot?: (host: HTMLElement) => HTMLElement | null;
}

export interface AngularBlockSpecOptions<
  Config extends AngularBlockConfig,
  B extends BlockSchema = Record<Config["type"], Config>,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> {
  readonly environmentInjector: EnvironmentInjector;
  readonly component: Type<{
    readonly context: InputSignal<AngularBlockContext<Config, B, I, S>>;
  }>;
  /** Resolves the stable editable descendant. Defaults to `[data-content-dom]`. */
  readonly findContentDOM?: (host: HTMLElement) => HTMLElement | null;
  /** Resolves the frame slot for a layout-only block. Defaults to [data-frame-slot]. */
  readonly findFrameSlot?: (host: HTMLElement) => HTMLElement | null;
  /** An Angular frame around the block content and its children. */
  readonly frame?: AngularBlockFrameOptions<Config, B, I, S>;
  readonly parse?: BlockImplementation<
    Config["type"],
    Config["propSchema"],
    Config["content"]
  >["parse"];
  /** Returning undefined uses the Angular content and frame snapshots. */
  readonly toExternalHTML?: (context: {
    readonly block: AngularBlockContext<Config, B, I, S>["block"];
    readonly editor: BlockNoteEditor<B, I, S>;
    readonly renderMode: "external";
    readonly nestingLevel: number;
  }) =>
    | {
        dom: HTMLElement | DocumentFragment;
        contentDOM?: HTMLElement;
        childrenDOM?: HTMLElement;
      }
    | undefined;
}

export function createAngularBlockSpec<
  const Name extends string,
  const Props extends PropSchema,
  const Content extends ContentMode,
  B extends BlockSchema = Record<Name, BlockConfig<Name, Props, Content>>,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
>(
  config: BlockConfig<Name, Props, Content>,
  {
    environmentInjector,
    component,
    findContentDOM = (host) => host.querySelector("[data-content-dom]"),
    findFrameSlot,
    frame,
    parse,
    toExternalHTML,
  }: AngularBlockSpecOptions<
    NoInfer<BlockConfig<Name, Props, Content>>,
    B,
    I,
    S
  >,
) {
  type Config = BlockConfig<Name, Props, Content>;
  type Context = AngularBlockContext<Config, B, I, S>;
  type Implementation = BlockImplementation<Name, Props, Content>;
  type Render = NonNullable<Implementation["render"]>;
  const frameOptions = config.layoutOnly ? { component, findFrameSlot } : frame;

  function checkBrowser(): void {
    if (!isPlatformBrowser(environmentInjector.get(PLATFORM_ID))) {
      throw new Error("Angular block rendering requires a browser.");
    }
  }

  function renderView(context: Context) {
    return createAngularView({
      component,
      environmentInjector,
      hostElement: environmentInjector.get(DOCUMENT).createElement("div"),
      inputs: { context },
      findContentDOM: config.content === "none" ? undefined : findContentDOM,
    });
  }

  // The upstream hook types the editor as a single-block schema. The caller's
  // component can declare the complete schema used to register this spec.
  function contextData(block: unknown, editor: Parameters<Render>[1]) {
    return {
      block: block as Context["block"],
      editor: editor as unknown as BlockNoteEditor<B, I, S>,
    };
  }

  function snapshot(context: Context) {
    const { dom, contentDOM, destroy } = renderView(context);
    destroy();
    return { dom, contentDOM };
  }

  function liveContext(block: { id: string }, editor: Parameters<Render>[1]) {
    const updateBlock: Extract<
      Context,
      { renderMode: "live" }
    >["updateBlock"] = (update) => {
      editor.updateBlock(
        block.id,
        update as Parameters<typeof editor.updateBlock>[1],
      );
    };
    return (current: unknown): Context => ({
      ...contextData(current, editor),
      renderMode: "live",
      updateBlock,
    });
  }

  const render: Render = function (block, editor) {
    checkBrowser();
    const data = contextData(block, editor);
    if (this.renderType !== "nodeView") {
      return snapshot({ ...data, renderMode: "external" });
    }

    const context = liveContext(block, editor);
    const view = renderView(context(block));

    return {
      dom: view.dom,
      contentDOM: view.contentDOM,
      destroy: view.destroy,
      update: () => {
        const current = editor.getBlock(block.id);
        if (current?.type !== config.type) {
          return false;
        }
        view.update({ context: context(current) });
        return true;
      },
    };
  };

  function createFrameRenderer(
    options: AngularBlockFrameOptions<Config, B, I, S>,
  ): NonNullable<Implementation["renderFrame"]> {
    const findSlot =
      options.findFrameSlot ??
      ((host: HTMLElement) =>
        host.querySelector<HTMLElement>("[data-frame-slot]"));
    return function (block, editor) {
      checkBrowser();
      // The frame hook supplies arbitrary inline and style schemas upstream.
      const owningEditor = editor as unknown as Parameters<Render>[1];
      const context = liveContext(block, owningEditor);
      const live = this.renderType === "nodeView";
      const view = createAngularView({
        component: options.component,
        environmentInjector,
        hostElement: environmentInjector.get(DOCUMENT).createElement("div"),
        inputs: {
          context: live
            ? context(block)
            : { ...contextData(block, owningEditor), renderMode: "external" },
        },
        findContentDOM: findSlot,
      });
      // createAngularView validates the required slot and tears down on failure.
      const slot = view.contentDOM!;
      slot.setAttribute("data-frame-slot", "");
      if (!live) {
        view.destroy();
        return { dom: view.dom, slot };
      }
      return {
        dom: view.dom,
        slot,
        destroy: view.destroy,
        update: (current) => view.update({ context: context(current) }),
      };
    };
  }

  return createBlockSpec<Name, Props, Content>(config, {
    parse,
    render: config.layoutOnly ? undefined : render,
    renderFrame: frameOptions && createFrameRenderer(frameOptions),
    toExternalHTML(block, editor, { nestingLevel } = { nestingLevel: 0 }) {
      checkBrowser();
      const context = {
        ...contextData(block, editor),
        renderMode: "external",
      } as const;
      return (
        toExternalHTML?.({ ...context, nestingLevel }) ??
        (frameOptions ? undefined : snapshot(context))
      );
    },
  })();
}
