// @livekit/components-react@2.0.4
// Apache-2.0

import { createIsSpeakingObserver } from "@livekit/components-core";
import { Accessor } from "solid-js";
import { useEnsureParticipant } from "../context";
import { useObservableState } from "./internal";

import type { Participant } from "livekit-client";

/**
 * The `useIsSpeaking` hook returns a `boolean` that indicates if the participant is speaking or not.
 * @example
 * ```tsx
 * const isSpeaking = useIsSpeaking(() => participant);
 * ```
 * @public
 */
export function useIsSpeaking(
  participant?: Accessor<Participant | undefined>,
): Accessor<boolean> {
  const p = useEnsureParticipant(participant);
  const isSpeaking = useObservableState(
    () => createIsSpeakingObserver(p()),
    () => p().isSpeaking,
  );

  return isSpeaking;
}
