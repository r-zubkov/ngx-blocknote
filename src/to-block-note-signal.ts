import { computed, DestroyRef, effect, inject, signal } from "@angular/core";
import type { Injector, Signal, ValueEqualityFn } from "@angular/core";
import type { Store } from "@blocknote/core";

export type ReadableBlockNoteStore<State> = Readonly<
  Pick<Store<State>, "state" | "subscribe">
>;

export interface BlockNoteSignalOptions<State, Selected> {
  selector: (state: State) => Selected;
  equal?: ValueEqualityFn<Selected>;
  injector?: Injector;
}

/** Subscribes to a fixed store until the injection scope is destroyed. */
export function toBlockNoteSignal<State, Selected>(
  store: ReadableBlockNoteStore<State>,
  options: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected>;
/** Follows the store returned by a reactive getter. */
export function toBlockNoteSignal<State, Selected>(
  store: () => ReadableBlockNoteStore<State>,
  options: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected>;
/** Returns undefined while the reactive getter has no store. */
export function toBlockNoteSignal<State, Selected>(
  store: () => ReadableBlockNoteStore<State> | undefined,
  options: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected | undefined>;
export function toBlockNoteSignal<State, Selected>(
  store:
    | ReadableBlockNoteStore<State>
    | (() => ReadableBlockNoteStore<State> | undefined),
  {
    selector,
    equal = Object.is,
    injector,
  }: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected | undefined> {
  if (typeof store === "function") {
    const active = computed(store);
    const revision = signal(0);
    effect(
      (onCleanup) => {
        const current = active();
        if (!current) {
          return;
        }
        onCleanup(
          current.subscribe(() => revision.update((value) => value + 1)),
        );
        // Include changes between the first read and the effect's subscription.
        revision.update((value) => value + 1);
      },
      { injector },
    );

    return computed(
      () => {
        const current = active();
        if (!current) {
          return undefined;
        }
        revision();
        return selector(current.state);
      },
      {
        equal: (previous, next) =>
          previous === undefined || next === undefined
            ? previous === next
            : equal(previous, next),
      },
    );
  }

  const destroyRef = injector ? injector.get(DestroyRef) : inject(DestroyRef);
  const selected = signal(selector(store.state), { equal });
  const unsubscribe = store.subscribe(({ currentVal }) => {
    if (!destroyRef.destroyed) {
      selected.set(selector(currentVal));
    }
  });
  destroyRef.onDestroy(unsubscribe);
  return selected.asReadonly();
}
