import "@angular/compiler";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  InjectionToken,
  Input,
  OnInit,
  createEnvironmentInjector,
  inject,
} from "@angular/core";
import { createApplication } from "@angular/platform-browser";
import { expect, test } from "vitest";
import { createAngularView } from "./angular-view-renderer";

const viewCounts = new InjectionToken<{ created: number; destroyed: number }>(
  "renderer test view counts",
);

@Component({
  selector: "ngx-renderer-test",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<strong>{{ context.label }}</strong
    ><span data-content></span>`,
})
class RendererTestComponent implements OnInit {
  @Input({ required: true }) context!: { label: string; fail?: boolean };

  constructor() {
    const counts = inject(viewCounts);
    counts.created++;
    inject(DestroyRef).onDestroy(() => counts.destroyed++);
  }

  ngOnInit(): void {
    if (this.context.fail) {
      throw new Error("Renderer test failed during change detection.");
    }
  }
}

test("renders synchronously and releases every view across repeated lifecycles and failed renders", async () => {
  const app = await createApplication();
  const counts = { created: 0, destroyed: 0 };
  const environmentInjector = createEnvironmentInjector(
    [{ provide: viewCounts, useValue: counts }],
    app.injector,
  );
  const initialViewCount = app.viewCount;
  const options = {
    component: RendererTestComponent,
    environmentInjector,
    inputs: { context: { label: "Initial" } },
  };

  try {
    for (let cycle = 1; cycle <= 5; cycle++) {
      const hostElement = document.createElement("ngx-renderer-test");
      const view = createAngularView({
        ...options,
        hostElement,
        findContentDOM: (host) => host.querySelector("[data-content]"),
      });

      expect(view.dom).toBe(hostElement);
      expect(view.dom.textContent).toBe("Initial");
      expect(view.contentDOM).toBe(hostElement.querySelector("[data-content]"));
      expect(app.viewCount).toBe(initialViewCount + 1);
      view.contentDOM?.append("Editor content");
      view.update({ context: { label: "Updated" } });
      expect(view.dom.textContent).toBe("UpdatedEditor content");
      expect(view.dom.querySelector("[data-content]")).toBe(view.contentDOM);

      view.destroy();
      view.destroy();
      expect(view.dom.textContent).toBe("UpdatedEditor content");
      expect(counts).toEqual({ created: cycle, destroyed: cycle });
      expect(app.viewCount).toBe(initialViewCount);
    }

    const withoutContent = createAngularView({
      ...options,
      hostElement: document.createElement("ngx-renderer-test"),
    });
    expect(withoutContent.contentDOM).toBeUndefined();
    withoutContent.destroy();

    expect(() =>
      createAngularView({
        ...options,
        hostElement: document.createElement("ngx-renderer-test"),
        inputs: { context: { label: "Initial", fail: true } },
      }),
    ).toThrow("Renderer test failed during change detection.");
    expect(counts).toEqual({ created: 7, destroyed: 7 });
    expect(app.viewCount).toBe(initialViewCount);

    expect(() =>
      createAngularView({
        ...options,
        hostElement: document.createElement("ngx-renderer-test"),
        findContentDOM: () => document.createElement("span"),
      }),
    ).toThrow("The Angular renderer must provide a contentDOM descendant.");
    expect(counts).toEqual({ created: 8, destroyed: 8 });
    expect(app.viewCount).toBe(initialViewCount);
  } finally {
    app.destroy();
    environmentInjector.destroy();
  }
});
