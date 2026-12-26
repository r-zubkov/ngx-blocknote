# ngx-blocknote

**Angular 22 adapter for the BlockNote editor engine**

`@r-zubkov/ngx-blocknote` is the core Angular adapter for `@blocknote/core`.
It mounts the editor in Angular. For ready-made toolbars and menus, use
[`@r-zubkov/ngx-blocknote-taiga-ui`][taiga-ui-repo] with the adapter.

[Quick start](#quick-start) · [UI implementations](#ui-implementations) ·
[Compatibility](#compatibility) · [Usage guide](docs/usage.md) ·
[Development](#development)

## UI implementations

- **Use ready-made controls.** [`@r-zubkov/ngx-blocknote-taiga-ui`][taiga-ui-repo]
  provides a formatting toolbar, slash menu, block insertion menu, and link
  editing. Follow the [quick start][taiga-ui-start] to set up the editor with
  these controls.
- **Build custom controls.** The [UI guide](docs/ui-implementation.md) shows
  how to connect your own Angular components to the editor.

## Quick start

This example mounts the editor without toolbars or menus.

### Install

Start in an existing standalone Angular CLI app.
Check the [compatibility table](#compatibility) for supported versions.

```sh
npm install @r-zubkov/ngx-blocknote
```

To try a [local build](#build-a-tarball), copy the tarball to your Angular app’s
root directory and run the following command there.

```sh
npm install ./r-zubkov-ngx-blocknote-0.2.0.tgz
```

### Add the editor styles

Paste these imports into your global stylesheet, such as `src/styles.css`.
The Inter import loads BlockNote’s bundled font. You can omit it if your app
supplies its own font.

```css
@import "@blocknote/core/fonts/inter.css";
@import "@blocknote/core/style.css";
```

Add `src/styles.d.ts` and make sure your app’s TypeScript configuration includes
it so TypeScript can resolve the CSS import in BlockNote’s declarations.

```ts
declare module "*.css";
```

### Mount the editor

Use this as `src/main.ts` in a small browser app. Make sure `src/index.html`
contains `<app-root></app-root>`.

```ts
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { BlockNoteEditor } from "@blocknote/core";
import { NgxBlockNoteComponent } from "@r-zubkov/ngx-blocknote";

@Component({
  selector: "app-root",
  imports: [NgxBlockNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ngx-blocknote [editor]="editor" />`,
})
class AppComponent {
  protected readonly editor = BlockNoteEditor.create({
    initialContent: [{ type: "paragraph", content: "Hello BlockNote" }],
  });
}

bootstrapApplication(AppComponent).catch(console.error);
```

Run `npx ng serve` and open the URL Angular prints. You should see an editable
paragraph that says **Hello BlockNote**. Click the paragraph and type to try it.

## Usage guide

- [Editor API and signals](docs/usage.md#editor-api) explains ownership,
  read-only mode, events, and extension stores.
- [Build your own Angular UI](docs/ui-implementation.md) lists editor controls
  and the BlockNote APIs for implementing them.
- [Save and load a document](docs/usage.md#save-and-load-a-document) shows how
  to persist the editor’s JSON and restore it on reload.
- [Custom renderers](docs/usage.md#custom-renderers) covers blocks, inline
  content, text styles, and frames. Start with the
  [single-block example](docs/usage.md#custom-blocks).
- [Server rendering and hydration](docs/usage.md#server-rendering-and-hydration)
  shows how to use the editor on an Angular SSR route.

Both guides ship with the package in `node_modules/@r-zubkov/ngx-blocknote/docs/`.

## Compatibility

| ngx-blocknote | angular   | `@blocknote/core`  |
| ------------- | --------- | ------------------ |
| `0.2.0`       | `^22.0.0` | `>=0.58.0 <0.59.0` |

See [Angular’s compatibility guide](https://angular.dev/reference/versions) for
Node.js and TypeScript requirements.

## Development

Use the Node.js and pnpm versions specified in [package.json](package.json).

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm test
pnpm pack:check
```

On Linux, add `--with-deps` to the Playwright install command if you need the
system browser dependencies. CI also runs `pnpm format:check`, `pnpm lint`,
`pnpm typecheck`, and `pnpm e2e --project=chromium`.

The Angular library lives in `src/`, with its public entry point at
`src/public-api.ts`. The consumer and browser fixtures live in `tests/`.

### Build a tarball

Run these commands from the repository root.

```sh
pnpm build
npm pack ./dist/ngx-blocknote
```

`pnpm build` builds the package in `dist/ngx-blocknote`. `npm pack` creates the
`r-zubkov-ngx-blocknote-<version>.tgz` file in the repository root. Use it with
the [local install command](#install).

## Support

Report bugs or request features in [GitHub Issues](https://github.com/r-zubkov/ngx-blocknote/issues).

## License

[MPL-2.0](LICENSE) · [BlockNote attribution](NOTICE) · [Changelog](CHANGELOG.md)

[taiga-ui-repo]: https://github.com/r-zubkov/ngx-blocknote-taiga-ui
[taiga-ui-start]: https://github.com/r-zubkov/ngx-blocknote-taiga-ui#quick-start
