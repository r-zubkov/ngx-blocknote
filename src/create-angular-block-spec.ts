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
  readonly parse?: BlockImplementation<
    Config["type"],
    Config["propSchema"],
    Config["content"]
  >["parse"];
  /** Returning undefined uses a synchronous snapshot of the component. */
  readonly toExternalHTML?: (context: {
    readonly block: AngularBlockContext<Config, B, I, S>["block"];
    readonly editor: BlockNoteEditor<B, I, S>;
    readonly renderMode: "external";
    readonly nestingLevel: number;
  }) =>
    | { dom: HTMLElement | DocumentFragment; contentDOM?: HTMLElement }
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
  config: BlockConfig<Name, Props, Content> & { readonly layoutOnly?: false },
  {
    environmentInjector,
    component,
    findContentDOM = (host) => host.querySelector("[data-content-dom]"),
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
  type Render = NonNullable<
    BlockImplementation<Name, Props, Content>["render"]
  >;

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

  return createBlockSpec<Name, Props, Content>(config, {
    parse,
    render(block, editor) {
      checkBrowser();
      const data = contextData(block, editor);
      if (this.renderType !== "nodeView") {
        return snapshot({ ...data, renderMode: "external" });
      }

      const updateBlock: Extract<
        Context,
        { renderMode: "live" }
      >["updateBlock"] = (update) => {
        editor.updateBlock(
          block.id,
          update as Parameters<typeof editor.updateBlock>[1],
        );
      };
      const view = renderView({ ...data, renderMode: "live", updateBlock });

      return {
        dom: view.dom,
        contentDOM: view.contentDOM,
        destroy: view.destroy,
        update: () => {
          const current = editor.getBlock(block.id);
          if (current?.type !== config.type) {
            return false;
          }
          view.update({
            context: {
              ...contextData(current, editor),
              renderMode: "live",
              updateBlock,
            },
          });
          return true;
        },
      };
    },
    toExternalHTML(block, editor, { nestingLevel } = { nestingLevel: 0 }) {
      checkBrowser();
      const context = {
        ...contextData(block, editor),
        renderMode: "external",
      } as const;
      return (
        toExternalHTML?.({ ...context, nestingLevel }) ?? snapshot(context)
      );
    },
  })();
}
