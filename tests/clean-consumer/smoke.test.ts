import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("imports the installed package root in Node without a browser DOM", async () => {
  assert.equal(typeof document, "undefined");

  const installedPath = fileURLToPath(
    import.meta.resolve("@r-zubkov/ngx-blocknote"),
  );
  const fixturePath = fileURLToPath(new URL("./", import.meta.url));
  assert.ok(
    relative(fixturePath, installedPath).startsWith(`node_modules${sep}`),
    `Expected a fixture-local install, got ${installedPath}`,
  );
  // Plain Node has no Angular linker, so load the JIT compiler for the APF build.
  await import("@angular/compiler");
  const { NgxBlockNoteComponent, NgxBlockNoteEditor } =
    await import("@r-zubkov/ngx-blocknote");
  const { BlockNoteEditor } = await import("@blocknote/core");
  assert.equal(typeof NgxBlockNoteComponent, "function");
  assert.equal(NgxBlockNoteEditor, BlockNoteEditor);
});

test("renders an Angular consumer on the server", async () => {
  // The fixture uses Angular's JIT compiler without a separate application build.
  await import("@angular/compiler");
  const { Component } = await import("@angular/core");
  const { bootstrapApplication } = await import("@angular/platform-browser");
  const { provideServerRendering, renderApplication } =
    await import("@angular/platform-server");
  const { NgxBlockNoteComponent, NgxBlockNoteEditor } =
    await import("@r-zubkov/ngx-blocknote");

  class ConsumerComponent {
    readonly editor = NgxBlockNoteEditor.create();
  }
  Component({
    selector: "consumer-root",
    imports: [NgxBlockNoteComponent],
    template: '<ngx-blocknote [editor]="editor" />',
  })(ConsumerComponent);

  const html = await renderApplication(
    (context) =>
      bootstrapApplication(
        ConsumerComponent,
        { providers: [provideServerRendering()] },
        context,
      ),
    { document: "<consumer-root></consumer-root>", url: "/" },
  );

  assert.match(html, /<ngx-blocknote[^>]*class="ngx-blocknote"/);
  assert.match(html, /<div class="ngx-blocknote-mount"><\/div>/);
  assert.doesNotMatch(html, /contenteditable|bn-editor/);
});

test("resolves the documented BlockNote stylesheet and font assets", async () => {
  const css = await readFile(
    new URL(import.meta.resolve("@blocknote/core/style.css")),
    "utf8",
  );
  const fontUrl = new URL(
    import.meta.resolve("@blocknote/core/fonts/inter.css"),
  );
  const fontCss = await readFile(fontUrl, "utf8");
  assert.match(css, /\.bn-editor/);
  const fontFiles = Array.from(fontCss.matchAll(/url\(["']?([^"')]+)["']?\)/g));
  assert.ok(fontFiles.length > 0);
  for (const [, path] of fontFiles) {
    assert.ok(path);
    assert.ok((await readFile(new URL(path, fontUrl))).length > 0);
  }
});
