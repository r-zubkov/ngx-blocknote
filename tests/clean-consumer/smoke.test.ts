import assert from "node:assert/strict";
import { relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("imports the installed package root in Node without a browser DOM", async () => {
  assert.equal(typeof document, "undefined");

  const installedPath = fileURLToPath(import.meta.resolve("ngx-blocknote"));
  const fixturePath = fileURLToPath(new URL("./", import.meta.url));
  assert.ok(
    relative(fixturePath, installedPath).startsWith(`node_modules${sep}`),
    `Expected a fixture-local install, got ${installedPath}`,
  );
  // Plain Node has no Angular linker, so load the JIT compiler for the APF build.
  await import("@angular/compiler");
  const { NgxBlockNoteComponent } = await import("ngx-blocknote");
  assert.equal(typeof NgxBlockNoteComponent, "function");
});

test("renders an Angular consumer on the server", async () => {
  // The fixture uses Angular's JIT compiler without a separate application build.
  await import("@angular/compiler");
  const { Component } = await import("@angular/core");
  const { bootstrapApplication } = await import("@angular/platform-browser");
  const { provideServerRendering, renderApplication } =
    await import("@angular/platform-server");

  class ConsumerComponent {}
  Component({
    selector: "consumer-root",
    template: "<main>Angular consumer SSR smoke</main>",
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

  assert.match(html, /<main>Angular consumer SSR smoke<\/main>/);
});
