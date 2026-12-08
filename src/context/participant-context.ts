// @livekit/components-react@2.0.4
// Apache-2.0

import type { Participant } from "livekit-client";
import { Accessor, createContext, createMemo, useContext } from "solid-js";
import { useMaybeTrackRefContext } from "./track-reference-context";

/** @public */
export const ParticipantContext =
  createContext<Accessor<Participant | undefined>>();

/**
 * Ensures that a participant is provided via context.
 * If not inside a `ParticipantContext`, an error is thrown on access.
 * @public
 */
export function useParticipantContext(): Accessor<Participant> {
  const ctx = useContext(ParticipantContext);
  const memo = createMemo(() => {
    const ref = ctx?.();
    if (!ref) {
      throw new Error(
        "tried to access participant context outside of participant context provider",
      );
    }
    return ref;
  });
  return memo;
}

/**
 * Returns a participant from the `ParticipantContext` if it exists, otherwise `undefined`.
 * @public
 */
export function useMaybeParticipantContext(): Accessor<
  Participant | undefined
> {
  const ctx = useContext(ParticipantContext);
  return () => ctx?.();
}

/**
 * Ensures that a participant is provided, either via context or explicitly as a parameter.
 * If not inside a `ParticipantContext` and no participant is provided, an error is thrown on access.
 * @public
 */
export function useEnsureParticipant(
  participant?: Accessor<Participant | undefined>,
): Accessor<Participant> {
  const context = useMaybeParticipantContext();
  const trackContext = useMaybeTrackRefContext();
  const memo = createMemo(() => {
    const p = participant?.() ?? context?.() ?? trackContext?.()?.participant;
    if (!p) {
      throw new Error(
        "No participant provided, make sure you are inside a participant context or pass the participant explicitly",
      );
    }
    return p;
  });
  return memo;
}
