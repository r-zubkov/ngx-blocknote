import "@angular/compiler";
import { Injector, runInInjectionContext } from "@angular/core";
import { injectBlockNoteEditor } from "@r-zubkov/ngx-blocknote";
import { expect, test } from "vitest";

test("reports a missing editor host", () => {
  const injector = Injector.create({ providers: [] });
  try {
    expect(() =>
      runInInjectionContext(injector, injectBlockNoteEditor),
    ).toThrow(
      "injectBlockNoteEditor() requires an enclosing NgxBlockNoteComponent.",
    );
  } finally {
    injector.destroy();
  }
});
