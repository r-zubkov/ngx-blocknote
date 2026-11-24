import { isPlatformBrowser } from "@angular/common";
import { DOCUMENT, PLATFORM_ID } from "@angular/core";
import type { EnvironmentInjector, InputSignal, Type } from "@angular/core";
import type {
  BlockNoteEditor,
  BlockSchema,
  CustomStyleImplementation,
  DefaultBlockSchema,
  DefaultInlineContentSchema,
  DefaultStyleSchema,
  InlineContentSchema,
  StyleConfig,
  StyleImplementation,
  StyleSchema,
  StyleSpec,
} from "@blocknote/core";
import { createAngularView } from "./angular-view-renderer";
import { createStyleMark } from "./block-note-style-mark";

type StyleValues = { boolean: true; string: string };

export type AngularStyleContext<
  Config extends StyleConfig,
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> = Readonly<{
  value: StyleValues[Config["propSchema"]];
  editor: BlockNoteEditor<B, I, S>;
  renderMode: "live" | "external";
}>;

export interface AngularStyleSpecOptions<
  Config extends StyleConfig,
  B extends BlockSchema = DefaultBlockSchema,
  I extends InlineContentSchema = DefaultInlineContentSchema,
  S extends StyleSchema = DefaultStyleSchema,
> {
  readonly environmentInjector: EnvironmentInjector;
  readonly component: Type<{
    readonly context: InputSignal<AngularStyleContext<Config, B, I, S>>;
  }>;
  /** Resolves the stable inline descendant. Defaults to `[data-content-dom]`. */
  readonly findContentDOM?: (host: HTMLElement) => HTMLElement | null;
  readonly parse?: CustomStyleImplementation<Config>["parse"];
  /** Returning undefined uses a synchronous snapshot of the component. */
  readonly toExternalHTML?: (
    context: AngularStyleContext<Config, B, I, S> & { renderMode: "external" },
  ) => { dom: HTMLElement; contentDOM: HTMLElement } | undefined;
}

/** Creates a BlockNote text style backed by an Angular component. */
export function createAngularStyleSpec<
  const Config extends StyleConfig,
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
  }: AngularStyleSpecOptions<NoInfer<Config>, B, I, S>,
): StyleSpec<Config> {
  type Context = AngularStyleContext<Config, B, I, S>;
  type RenderArgs = Parameters<StyleImplementation<Config>["render"]>;

  function contextFor<Mode extends Context["renderMode"]>(
    renderMode: Mode,
    [value, editor]: RenderArgs,
  ): Context & { renderMode: Mode } {
    if (!isPlatformBrowser(environmentInjector.get(PLATFORM_ID))) {
      throw new Error("Angular style rendering requires a browser.");
    }
    return {
      value: (config.propSchema === "boolean"
        ? true
        : value) as Context["value"],
      editor: editor as Context["editor"],
      renderMode,
    };
  }

  function renderView(context: Context) {
    return createAngularView({
      component,
      environmentInjector,
      hostElement: environmentInjector.get(DOCUMENT).createElement("span"),
      inputs: { context },
      findContentDOM,
    });
  }

  function snapshot(context: Context) {
    const { dom, contentDOM, destroy } = renderView(context);
    destroy();
    return { dom, contentDOM };
  }

  return createStyleMark(
    config,
    parse,
    (...args) => renderView(contextFor("live", args)),
    (...args) => snapshot(contextFor("external", args)),
    (...args) => {
      const context = contextFor("external", args);
      return toExternalHTML?.(context) ?? snapshot(context);
    },
  );
}
