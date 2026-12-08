// @livekit/components-react@2.0.4
// Apache-2.0

import {
  type TrackReferenceOrPlaceholder,
  mutedObserver,
} from "@livekit/components-core";
import type { Participant, Track } from "livekit-client";
import { Accessor, createEffect, createSignal, onCleanup } from "solid-js";
import { useEnsureParticipant } from "../context";

/** @public */
export interface UseIsMutedOptions {
  participant?: Accessor<Participant | undefined>;
}

/**
 * The `useIsMuted` hook is used to implement the `TrackMutedIndicator` or your custom implementation of it.
 * It returns a `boolean` that indicates if the track is muted or not.
 *
 * @example
 * ```tsx
 * const isMuted = useIsMuted(() => track);
 * ```
 * @public
 */
export function useIsMuted(
  trackRef: Accessor<TrackReferenceOrPlaceholder>,
): Accessor<boolean>;
export function useIsMuted(
  sourceOrTrackRef: Accessor<TrackReferenceOrPlaceholder | Track.Source>,
  options: UseIsMutedOptions = {},
): Accessor<boolean> {
  const passedParticipant = () => {
    const ref = sourceOrTrackRef();
    return typeof ref === "string" ? options.participant?.() : ref.participant;
  };

  const p = useEnsureParticipant(passedParticipant);

  const ref = () => {
    const r = sourceOrTrackRef();
    return typeof r === "string"
      ? { participant: p(), source: r, publication: undefined }
      : r;
  };

  const isMutedNow = () => {
    const r = ref();

    return !!(
      r.publication?.isMuted || p().getTrackPublication(r.source)?.isMuted
    );
  };

  const [isMuted, setIsMuted] = createSignal(isMutedNow());

  createEffect(() => {
    const listener = mutedObserver(ref()).subscribe(setIsMuted);
    onCleanup(() => listener.unsubscribe());
  });

  return isMuted;
}
