# ngx-blocknote

**BlockNote for Angular 22.** Mount an editor with `<ngx-blocknote>`, connect it
to Angular inputs, outputs, and signals, and render your own blocks with
standalone Angular components. Bring your own toolbar and menus.

[Quick start](#quick-start) · [Compatibility](#compatibility) ·
[Usage guide](docs/usage.md) · [Development](#development)

## Quick start

### Install

Start in an existing standalone Angular CLI app on Angular 22.3 or newer in
the 22.x series. When the npm prerelease is available, install it from the
`next` channel.

```sh
npm install @blocknote/core@0.57.0 @r-zubkov/ngx-blocknote@next
```

To try a [local build](#build-a-tarball), copy the tarball to the app root
and install it there.

```sh
npm install @blocknote/core@0.57.0 ./r-zubkov-ngx-blocknote-0.1.0-next.0.tgz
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

- [Editor API and signals](docs/usage.md#editor-api) explains ownership, read-only mode,
  events, and extension stores.
- [Custom renderers](docs/usage.md#custom-renderers) walks through a schema with
  an alert block, a mention, a text style, and a layout.
- [Server rendering and hydration](docs/usage.md#server-rendering-and-hydration)
  shows how to use the editor on an Angular SSR route.

The guide ships with the package at
`node_modules/@r-zubkov/ngx-blocknote/docs/usage.md`.

## Compatibility

| Dependency     | Supported versions                                                       |
| -------------- | ------------------------------------------------------------------------ |
| Angular        | `>=22.3.0 <23.0.0`, using zoneless change detection                      |
| BlockNote core | `>=0.57.0 <0.58.0`                                                       |
| RxJS           | `^7.4.0`                                                                 |
| Node.js        | `^22.22.3`, `^24.15.0`, or `>=26.0.0`, subject to Angular’s requirements |
| TypeScript     | Angular-compatible `6.0.x`                                               |

[Angular version compatibility](https://angular.dev/reference/versions)

## Development

Use the Node.js range above and the pnpm version specified in `package.json`.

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

The build outputs an ESM Angular package with partial compilation. Use the
resulting `r-zubkov-ngx-blocknote-<version>.tgz` in the
[local install command](#install).

## License

[MPL-2.0](LICENSE) · [BlockNote attribution](NOTICE) · [Changelog](CHANGELOG.md)
