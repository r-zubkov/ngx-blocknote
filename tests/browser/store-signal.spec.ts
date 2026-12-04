import "@angular/compiler";
import { computed, Injector, runInInjectionContext } from "@angular/core";
import { Store } from "@blocknote/core";
import { toBlockNoteSignal } from "@r-zubkov/ngx-blocknote";
import { expect, test, vi } from "vitest";

test("selects updates, suppresses equal values, and unsubscribes on destroy", () => {
  const store = new Store({ count: 1, label: "initial" });
  const injector = Injector.create({ providers: [] });
  const selected = toBlockNoteSignal(store, {
    selector: ({ count }) => ({ count }),
    equal: (previous, current) => previous.count === current.count,
    injector,
  });
  const selectCount = vi.fn(() => selected().count);
  const count = computed(selectCount);

  try {
    expect(count()).toBe(1);
    store.setState({ count: 1, label: "unrelated" });
    expect(count()).toBe(1);
    expect(selectCount).toHaveBeenCalledTimes(1);

    store.setState({ count: 2, label: "changed" });
    expect(count()).toBe(2);
    expect(selectCount).toHaveBeenCalledTimes(2);
  } finally {
    injector.destroy();
  }

  expect(store.listeners.size).toBe(0);
  store.setState({ count: 3, label: "after destroy" });
  expect(count()).toBe(2);
});

test("uses Object.is by default in the current injection context", () => {
  const store = new Store({ value: NaN });
  const injector = Injector.create({ providers: [] });
  try {
    const selected = runInInjectionContext(injector, () =>
      toBlockNoteSignal(store, { selector: ({ value }) => value }),
    );
    const read = vi.fn(selected);
    const value = computed(read);
    expect(value()).toBeNaN();
    store.setState({ value: NaN });
    expect(value()).toBeNaN();
    expect(read).toHaveBeenCalledTimes(1);

    store.setState({ value: 0 });
    expect(value()).toBe(0);
    store.setState({ value: -0 });
    expect(value()).toBe(-0);
  } finally {
    injector.destroy();
  }
});
