// @livekit/components-react@2.0.4
// Apache-2.0
import {
  type TrackReferenceOrPlaceholder,
  getTrackReferenceId,
  mutedObserver,
} from '@livekit/components-core'
import type { Participant, Track } from 'livekit-client'
import { useEnsureParticipant } from '../context'
import { type Accessor, createMemo } from 'solid-js'
import { useObservableState } from './internal'

/** @public */
export interface UseIsMutedOptions {
  participant?: Participant
}

/**
 * The `useIsMuted` hook returns a reactive signal indicating whether a track
 * is currently muted.
 *
 * Use it to implement a `TrackMutedIndicator` or any custom mute state display.
 *
 * @example
 * ```tsx
 * const isMuted = useIsMuted(track);
 * <Show when={isMuted()}>
 *   <MutedIcon />
 * </Show>
 * ```
 * @public
 */
export function useIsMuted(trackRef: TrackReferenceOrPlaceholder): Accessor<boolean>
export function useIsMuted(
  sourceOrTrackRef: TrackReferenceOrPlaceholder | Track.Source,
  options: UseIsMutedOptions = {},
): Accessor<boolean> {
  const passedParticipant =
    typeof sourceOrTrackRef === 'string' ? options.participant : sourceOrTrackRef.participant
  const p = useEnsureParticipant(passedParticipant)

  const ref =
    typeof sourceOrTrackRef === 'string'
      ? { participant: p, source: sourceOrTrackRef }
      : sourceOrTrackRef

  // createMemo tracks the track reference reactively so the observable
  // is recreated whenever the ref identity changes. This replaces the
  // React-style dependency array that was previously passed to createEffect
  // as a second argument — Solid's createEffect does not accept a dependency
  // array and silently ignores it, which caused the effect to never re-run
  // when the track reference changed.
  const observable = createMemo(() => mutedObserver(ref))

  const initialMuted = !!(
    ref.publication?.isMuted || p.getTrackPublication(
      typeof sourceOrTrackRef === 'string' ? sourceOrTrackRef : ref.source!
    )?.isMuted
  )

  return useObservableState(observable(), initialMuted)
}
