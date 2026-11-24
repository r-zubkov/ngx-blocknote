import { DestroyRef, inject, signal } from "@angular/core";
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

/** Reads a BlockNote store as a signal scoped to the Angular injection context. */
export function toBlockNoteSignal<State, Selected>(
  store: ReadableBlockNoteStore<State>,
  {
    selector,
    equal = Object.is,
    injector,
  }: BlockNoteSignalOptions<State, Selected>,
): Signal<Selected> {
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
