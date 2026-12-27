import type { Injector, Signal } from "@angular/core";
import type { Store } from "@blocknote/core";
import { toBlockNoteSignal } from "@r-zubkov/ngx-blocknote";

declare const store: Store<{ count: number }>;
declare const injector: Injector;

const count = toBlockNoteSignal(store, {
  injector,
  selector: (state) => state.count,
});
export const countSignal: Signal<number> = count;

declare const current: Signal<typeof store | undefined>;
export const optionalCount: Signal<number | undefined> = toBlockNoteSignal(
  current,
  { injector, selector: (state) => state.count },
);
export const requiredCount: Signal<number> = toBlockNoteSignal(() => store, {
  injector,
  selector: (state) => state.count,
});
