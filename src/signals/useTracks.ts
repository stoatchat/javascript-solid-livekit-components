// @livekit/components-react@2.0.4
// Apache-2.0

import { Accessor, createEffect, createMemo, createSignal, onCleanup } from 'solid-js'

import {
  type SourcesArray,
  type TrackReference,
  type TrackReferenceOrPlaceholder,
  type TrackReferencePlaceholder,
  type TrackSourceWithOptions,
  isSourceWitOptions,
  isSourcesWithOptions,
  log,
  trackReferencesObservable,
} from '@livekit/components-core'
import type { Participant, Room, RoomEvent } from 'livekit-client'
import { Track } from 'livekit-client'

import { useEnsureRoom } from '../context'

/** @public */
export type UseTracksOptions = {
  updateOnlyOn?: RoomEvent[]
  onlySubscribed?: boolean
  room?: Room
}

/** @public */
export type UseTracksHookReturnType<T> = T extends Track.Source[]
  ? TrackReference[]
  : T extends TrackSourceWithOptions[]
  ? TrackReferenceOrPlaceholder[]
  : never

/**
 * The `useTracks` hook returns a reactive signal containing an array of
 * `TrackReference` or `TrackReferenceOrPlaceholder` depending on the
 * provided `sources` property.
 *
 * If only subscribed tracks are desired, set `onlySubscribed` to `true`.
 *
 * @example
 * ```ts
 * // Return all camera track references.
 * const trackReferences = useTracks([Track.Source.Camera])
 * ```
 *
 * @example
 * ```ts
 * // Return camera tracks plus placeholders for participants without a camera.
 * const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }])
 * ```
 * @public
 */
export function useTracks<T extends SourcesArray = Track.Source[]>(
  sources: T = [
    Track.Source.Camera,
    Track.Source.Microphone,
    Track.Source.ScreenShare,
    Track.Source.ScreenShareAudio,
    Track.Source.Unknown,
  ] as T,
  options: UseTracksOptions = {},
): Accessor<UseTracksHookReturnType<T>> {
  const room = useEnsureRoom(options.room)
  const [trackReferences, setTrackReferences] = createSignal<TrackReference[]>([])
  const [participants, setParticipants] = createSignal<Participant[]>([])

  const sources_ = createMemo(() =>
    sources.map(s => (isSourceWitOptions(s) ? s.source : s))
  )

  createEffect(() => {
    // Reading room() and sources_() inside the effect body means Solid will
    // automatically re-run this effect when either changes. No dependency
    // array is needed or accepted.
    const subscription = trackReferencesObservable(room(), sources_(), {
      additionalRoomEvents: options.updateOnlyOn,
      onlySubscribed: options.onlySubscribed,
    }).subscribe(({ trackReferences, participants }) => {
      log.debug('setting track bundles', trackReferences, participants)
      setTrackReferences(trackReferences)
      setParticipants(participants)
    })

    // onCleanup runs when the effect re-runs or the scope is disposed.
    // Returning a cleanup function from createEffect is a React pattern
    // that Solid ignores, causing subscription leaks.
    onCleanup(() => subscription.unsubscribe())
  })

  const maybeTrackReferences = createMemo(() => {
    if (isSourcesWithOptions(sources)) {
      const requirePlaceholder = requiredPlaceholders(sources, participants())
      const trackReferencesWithPlaceholders: TrackReferenceOrPlaceholder[] = Array.from(
        trackReferences(),
      )

      participants().forEach(participant => {
        if (requirePlaceholder.has(participant.identity)) {
          const sourcesToAddPlaceholder = requirePlaceholder.get(participant.identity) ?? []
          sourcesToAddPlaceholder.forEach(placeholderSource => {
            if (
              trackReferences().find(
                ({ participant: p, publication }) =>
                  participant.identity === p.identity &&
                  publication.source === placeholderSource,
              )
            ) {
              return
            }
            log.debug(
              `Add ${placeholderSource} placeholder for participant ${participant.identity}.`,
            )
            const placeholder: TrackReferencePlaceholder = {
              participant,
              source: placeholderSource,
            }
            trackReferencesWithPlaceholders.push(placeholder)
          })
        }
      })
      return trackReferencesWithPlaceholders
    } else {
      return trackReferences()
    }
  })

  return maybeTrackReferences as Accessor<UseTracksHookReturnType<T>>
}

function difference<T>(setA: Set<T>, setB: Set<T>): Set<T> {
  const _difference = new Set(setA)
  for (const elem of setB) {
    _difference.delete(elem)
  }
  return _difference
}

export function requiredPlaceholders<T extends SourcesArray>(
  sources: T,
  participants: Participant[],
): Map<Participant['identity'], Track.Source[]> {
  const placeholderMap = new Map<Participant['identity'], Track.Source[]>()
  if (isSourcesWithOptions(sources)) {
    const sourcesThatNeedPlaceholder = sources
      .filter(sourceWithOption => sourceWithOption.withPlaceholder)
      .map(sourceWithOption => sourceWithOption.source)

    participants.forEach(participant => {
      const sourcesOfSubscribedTracks = participant
        .getTrackPublications()
        .map(pub => pub.track?.source)
        .filter((trackSource): trackSource is Track.Source => trackSource !== undefined)
      const placeholderNeededForThisParticipant = Array.from(
        difference(new Set(sourcesThatNeedPlaceholder), new Set(sourcesOfSubscribedTracks)),
      )
      if (placeholderNeededForThisParticipant.length > 0) {
        placeholderMap.set(participant.identity, placeholderNeededForThisParticipant)
      }
    })
  }
  return placeholderMap
}
