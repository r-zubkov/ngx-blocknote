import "@angular/compiler";
import {
  computed,
  Injector,
  runInInjectionContext,
  signal,
} from "@angular/core";
import { createApplication } from "@angular/platform-browser";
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

test("switches subscriptions even when the selected values match", async () => {
  const app = await createApplication();
  const a = new Store({ count: 1, label: "A" });
  const b = new Store({ count: 1, label: "B" });
  const active = signal(a);
  const selected = toBlockNoteSignal(active, {
    injector: app.injector,
    selector: ({ count }) => ({ count }),
    equal: (previous, next) => previous.count === next.count,
  });
  const read = vi.fn(() => selected().count);
  const count = computed(read);
  try {
    expect(count()).toBe(1);
    await app.whenStable();
    expect(a.listeners.size).toBe(1);
    expect(b.listeners.size).toBe(0);

    active.set(b);
    expect(count()).toBe(1);
    await app.whenStable();
    expect(a.listeners.size).toBe(0);
    expect(b.listeners.size).toBe(1);
    a.setState({ count: 2, label: "A" });
    b.setState({ count: 1, label: "unrelated" });
    expect(count()).toBe(1);
    expect(read).toHaveBeenCalledTimes(1);
    b.setState({ count: 3, label: "B" });
    expect(count()).toBe(3);

    active.set(a);
    expect(count()).toBe(2);
    await app.whenStable();
    expect(a.listeners.size).toBe(1);
    expect(b.listeners.size).toBe(0);
    b.setState({ count: 4, label: "B" });
    expect(count()).toBe(2);
    a.setState({ count: 5, label: "A" });
    expect(count()).toBe(5);
  } finally {
    app.destroy();
  }
  expect(a.listeners.size).toBe(0);
  expect(b.listeners.size).toBe(0);
});

test("clears a missing store and reads the latest value on reattachment", async () => {
  const app = await createApplication();
  const store = new Store(true);
  const available = signal(true);
  try {
    const visible = runInInjectionContext(app.injector, () =>
      toBlockNoteSignal(() => (available() ? store : undefined), {
        selector: (show) => show,
      }),
    );
    await app.whenStable();
    expect(visible()).toBe(true);
    available.set(false);
    expect(visible()).toBeUndefined();
    await app.whenStable();
    expect(store.listeners.size).toBe(0);
    store.setState(false);
    available.set(true);
    expect(visible()).toBe(false);
    await app.whenStable();
    expect(store.listeners.size).toBe(1);
  } finally {
    app.destroy();
  }
  expect(store.listeners.size).toBe(0);
});
