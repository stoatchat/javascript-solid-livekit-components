// @livekit/components-react@2.0.4
// Apache-2.0

import type { Observable } from "rxjs";
import {
  Accessor,
  createEffect,
  createSignal,
  onCleanup,
  untrack,
} from "solid-js";

/**
 * @internal
 */
export function useObservableState<T>(
  observable: Accessor<Observable<T> | undefined>,
  startWith: Accessor<T>,
): Accessor<T> {
  const [state, setState] = createSignal<T>(startWith());
  createEffect(() => {
    // observable state doesn't run in SSR
    if (typeof window === "undefined") return;

    const obs = observable();
    if (!obs) return;
    untrack(() => setState(() => startWith()));
    const subscription = obs.subscribe(setState);
    onCleanup(() => subscription.unsubscribe());
  });
  return state;
}
