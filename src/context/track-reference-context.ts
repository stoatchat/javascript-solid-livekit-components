// @livekit/components-react@2.0.4
// Apache-2.0

import type { TrackReferenceOrPlaceholder } from "@livekit/components-core";
import { Accessor, createContext, createMemo, useContext } from "solid-js";

/**
 * This context provides a `TrackReferenceOrPlaceholder` to all child components.
 * @public
 */
export const TrackRefContext =
  createContext<Accessor<TrackReferenceOrPlaceholder | undefined>>();

/**
 * Ensures that a track reference is provided via context.
 * If not inside a `TrackRefContext`, an error is thrown on access.
 * @public
 */
export function useTrackRefContext(): Accessor<TrackReferenceOrPlaceholder> {
  const ctx = useContext(TrackRefContext);
  const memo = createMemo(() => {
    const ref = ctx?.();
    if (!ref) {
      throw new Error(
        "tried to access track context outside of track context provider",
      );
    }
    return ref;
  });
  return memo;
}

/**
 * Returns a track reference from the `TrackRefContext` if it exists, otherwise `undefined`.
 * @public
 */
export function useMaybeTrackRefContext(): Accessor<
  TrackReferenceOrPlaceholder | undefined
> {
  const ctx = useContext(TrackRefContext);
  return () => ctx?.();
}

/**
 * Ensures that a track reference is provided, either via context or explicitly as a parameter.
 * If not inside a `TrackRefContext` and no track reference is provided, an error is thrown on access.
 * @public
 */
export function useEnsureTrackRef(
  trackRef?: Accessor<TrackReferenceOrPlaceholder | undefined>,
): Accessor<TrackReferenceOrPlaceholder> {
  const context = useMaybeTrackRefContext();
  const memo = createMemo(() => {
    const ref = trackRef?.() ?? context?.();
    if (!ref) {
      throw new Error(
        "No TrackRef, make sure you are inside a TrackRefContext or pass the TrackRef explicitly",
      );
    }
    return ref;
  });
  return memo;
}
