# ngx-blocknote

`ngx-blocknote` is a headless Angular 22 zoneless adapter for `@blocknote/core`.

## Styles and fonts

Import BlockNote's stylesheet from the application's global stylesheet.
Import the Inter stylesheet as well if the application should load BlockNote's
bundled Inter fonts.

```css
@import "@blocknote/core/fonts/inter.css";
@import "@blocknote/core/style.css";
```

Use `.ngx-blocknote` for layout around the host and `.ngx-blocknote-mount` for
the editor's mount element. The adapter adds no global CSS.

## Server rendering and hydration

With Angular hydration enabled, the server renders an empty mount element.
Angular reuses that element on the client, and the adapter mounts the
caller-owned editor in it during a browser render. Keep the host and its
projected content consistent between the server and the initial client render.
Run any browser-only editor setup in the browser.
