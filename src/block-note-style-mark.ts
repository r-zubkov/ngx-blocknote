import {
  addStyleAttributes,
  BlockNoteEditor,
  createStyleSpec,
} from "@blocknote/core";
import type {
  CustomStyleImplementation,
  StyleConfig,
  StyleImplementation,
  StyleSpec,
} from "@blocknote/core";

type StyleRender<Config extends StyleConfig> =
  StyleImplementation<Config>["render"];

export function createStyleMark<Config extends StyleConfig>(
  config: Config,
  parse: CustomStyleImplementation<Config>["parse"],
  renderLive: (
    ...args: Parameters<StyleRender<Config>>
  ) => ReturnType<StyleRender<Config>> & { destroy(): void },
  renderSnapshot: StyleRender<Config>,
  renderExternal: StyleRender<Config>,
): StyleSpec<Config> {
  // The public style renderer receives only the style value and its return
  // type omits cleanup. BlockNote 0.57.0 supplies the owning editor in mark
  // options and stores the style value in stringValue.
  const base = createStyleSpec(config, {
    parse,
    render() {
      throw new Error("Angular styles require an editor when rendering.");
    },
  });

  function getEditor(options: { editor?: unknown }) {
    const { editor } = options;
    if (!(editor instanceof BlockNoteEditor)) {
      throw new Error(
        "BlockNote did not supply the editor for the Angular mark.",
      );
    }
    return editor;
  }

  const decorate = <View extends ReturnType<StyleRender<Config>>>(
    view: View,
    value: Parameters<StyleRender<Config>>[0],
  ): View => {
    addStyleAttributes(view, config.type, value, config.propSchema);
    return view;
  };

  return {
    ...base,
    implementation: {
      mark: base.implementation.mark.extend<{ editor?: unknown }>({
        addMarkView() {
          const editor = getEditor(this.options);
          return ({ mark }) => {
            const value = mark.attrs["stringValue"];
            return decorate(renderLive(value, editor), value);
          };
        },
        renderHTML({ mark }) {
          const value = mark.attrs["stringValue"];
          return decorate(
            renderExternal(value, getEditor(this.options)),
            value,
          );
        },
      }),
      render: (value, editor) => decorate(renderSnapshot(value, editor), value),
      toExternalHTML: (value, editor) =>
        decorate(renderExternal(value, editor), value),
    },
  };
}
