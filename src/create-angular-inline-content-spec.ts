import { isPlatformBrowser } from "@angular/common";
import { DOCUMENT, PLATFORM_ID } from "@angular/core";
import type { EnvironmentInjector, InputSignal, Type } from "@angular/core";
import {
  createInlineContentSpec,
  inlineContentToNodes,
  nodeToCustomInlineContent,
} from "@blocknote/core";
import type {
  BlockNoteEditor,
  BlockSchema,
  CustomInlineContentConfig,
  CustomInlineContentImplementation,
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentFromConfig,
  InlineContentSchema,
  InlineContentSpec,
  PartialCustomInlineContentFromConfig,
  StyleSchema,
} from "@blocknote/core";
import { createAngularView } from "./angular-view-renderer";

type InlineNode<
  Config extends CustomInlineContentConfig,
  S extends StyleSchema,
> = Parameters<CustomInlineContentImplementation<Config, S>["render"]>[3];

export type AngularInlineContentContext<
  Config extends CustomInlineContentConfig,
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> = Readonly<{
  inlineContent: InlineContentFromConfig<Config, S>;
  editor: BlockNoteEditor<B, I, S>;
}> &
  (
    | Readonly<{
        renderMode: "live";
        node: InlineNode<Config, S>;
        getPos: () => number | undefined;
        /** Replaces this inline element with the supplied content and props. */
        updateInlineContent: (
          update: PartialCustomInlineContentFromConfig<Config, S>,
        ) => void;
      }>
    | Readonly<{ renderMode: "external" }>
  );

export interface AngularInlineContentSpecOptions<
  Config extends CustomInlineContentConfig,
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> {
  readonly environmentInjector: EnvironmentInjector;
  readonly component: Type<{
    readonly context: InputSignal<AngularInlineContentContext<Config, B, I, S>>;
  }>;
  /** Resolves the stable editable descendant. Defaults to `[data-content-dom]`. */
  readonly findContentDOM?: (host: HTMLElement) => HTMLElement | null;
  readonly parse?: CustomInlineContentImplementation<Config, S>["parse"];
  /** Returning undefined uses a synchronous snapshot of the component. */
  readonly toExternalHTML?: (
    context: Extract<
      AngularInlineContentContext<Config, B, I, S>,
      { renderMode: "external" }
    >,
  ) =>
    | { dom: HTMLElement | DocumentFragment; contentDOM?: HTMLElement }
    | undefined;
}

/** Creates a BlockNote inline spec backed by an Angular component. */
export function createAngularInlineContentSpec<
  const Config extends CustomInlineContentConfig,
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
>(
  config: Config,
  {
    component,
    environmentInjector,
    findContentDOM = (host) => host.querySelector("[data-content-dom]"),
    parse,
    toExternalHTML,
  }: AngularInlineContentSpecOptions<NoInfer<Config>, B, I, S>,
): InlineContentSpec<Config> {
  type Context = AngularInlineContentContext<Config, B, I, S>;

  function checkBrowser(): void {
    if (!isPlatformBrowser(environmentInjector.get(PLATFORM_ID))) {
      throw new Error("Angular inline content rendering requires a browser.");
    }
  }

  function renderView(context: Context) {
    checkBrowser();
    return createAngularView({
      component,
      environmentInjector,
      hostElement: environmentInjector.get(DOCUMENT).createElement("span"),
      inputs: { context },
      findContentDOM: config.content === "none" ? undefined : findContentDOM,
    });
  }

  const spec: InlineContentSpec<Config> = createInlineContentSpec<Config, S>(
    config,
    {
      parse,
      toExternalHTML:
        toExternalHTML &&
        ((inlineContent, editor) => {
          checkBrowser();
          const typedEditor = editor as BlockNoteEditor<B, I, S>;
          return (
            toExternalHTML({
              inlineContent,
              editor: typedEditor,
              renderMode: "external",
            }) ?? spec.implementation.render(inlineContent, () => {}, editor)
          );
        }),
      render(inlineContent, _replace, editor, node, getPos) {
        const typedEditor = editor as BlockNoteEditor<B, I, S>;
        if (getPos() === undefined) {
          const { dom, contentDOM, destroy } = renderView({
            inlineContent,
            editor: typedEditor,
            renderMode: "external",
          });
          destroy();
          return { dom, contentDOM };
        }

        let active = true;
        const position = () => (active ? getPos() : undefined);
        const updateInlineContent: Extract<
          Context,
          { renderMode: "live" }
        >["updateInlineContent"] = (replacement) => {
          const from = position();
          if (from === undefined) return;

          // The upstream replacement callback closes over the initial node size.
          // Read the current node so editing the slot before replacement is safe.
          editor.transact((transaction) => {
            const current = transaction.doc.nodeAt(from);
            if (current?.type !== node.type) return;

            const nodes = inlineContentToNodes([replacement], editor.pmSchema);
            transaction.replaceWith(
              from,
              from + current.nodeSize,
              nodes.map((replacementNode) =>
                replacementNode.mark(current.marks),
              ),
            );
          });
        };
        const live = {
          editor: typedEditor,
          renderMode: "live",
          getPos: position,
          updateInlineContent,
        } as const;
        const view = renderView({ ...live, inlineContent, node });

        // BlockNote forwards the render result to the ProseMirror node view.
        return {
          dom: view.dom,
          contentDOM: view.contentDOM,
          update(nextNode: typeof node) {
            if (!nextNode.sameMarkup(node)) return false;

            const current = nodeToCustomInlineContent(
              nextNode,
              typedEditor.schema.inlineContentSchema,
              typedEditor.schema.styleSchema,
            ) as unknown as InlineContentFromConfig<Config, S>;
            view.update({
              context: { ...live, node: nextNode, inlineContent: current },
            });
            return true;
          },
          destroy() {
            active = false;
            view.destroy();
          },
        };
      },
    },
  );

  return spec;
}
