// @livekit/components-react@2.0.4
// Apache-2.0

import type { TrackIdentifier } from '@livekit/components-core'
import { isTrackReference } from '@livekit/components-core'
import { setupMediaTrack, log, isLocal, getTrackByIdentifier } from '@livekit/components-core'
import { createEffect, createMemo, createSignal, onCleanup } from 'solid-js'
import type { JSX } from 'solid-js/jsx-runtime'

/** @public */
export interface UseMediaTrackOptions {
  element?: () => HTMLMediaElement | undefined
  props?: JSX.HTMLAttributes<HTMLVideoElement | HTMLAudioElement>
}

/**
 * @internal
 *
 * Sets up a media track subscription for a given track identifier and
 * returns reactive signals for the track's current publication, mute state,
 * subscription state, and element props.
 */
export function useMediaTrackBySourceOrName(
  observerOptions: TrackIdentifier,
  options: UseMediaTrackOptions = {},
) {
  const [publication, setPublication] = createSignal(getTrackByIdentifier(observerOptions))
  const [isMuted, setMuted] = createSignal(publication()?.isMuted)
  const [isSubscribed, setSubscribed] = createSignal(publication()?.isSubscribed)
  const [track, setTrack] = createSignal(publication()?.track)
  const [orientation, setOrientation] = createSignal<'landscape' | 'portrait'>('landscape')

  let previousElement: HTMLMediaElement | undefined

  // createMemo with no dependency array. Solid tracks observerOptions
  // reactively via the signals read inside the memo body.
  // The previous code passed a dependency array as the second argument,
  // which Solid silently ignores.
  const mediaTrack = createMemo(() => setupMediaTrack(observerOptions))

  // Subscribe to track publication updates.
  createEffect(() => {
    const subscription = mediaTrack().trackObserver.subscribe(pub => {
      log.debug('update track', pub)
      setPublication(pub)
      setMuted(pub?.isMuted)
      setSubscribed(pub?.isSubscribed)
      setTrack(pub?.track)
    })

    // onCleanup is the correct Solid teardown pattern.
    // The previous code returned the cleanup function from createEffect,
    // which React supports but Solid ignores, causing a subscription leak.
    onCleanup(() => subscription.unsubscribe())
  })

  // Attach and detach the track from the media element reactively.
  createEffect(() => {
    const t = track()
    const el = options.element?.()

    if (t) {
      if (previousElement) {
        t.detach(previousElement)
      }
      if (el && !(isLocal(observerOptions.participant) && t.kind === 'audio')) {
        console.info('attaching!')
        t.attach(el)
      }
    }

    previousElement = el

    onCleanup(() => {
      if (previousElement) {
        t?.detach(previousElement)
      }
    })
  })

  // Update orientation signal when video dimensions are known.
  // TODO: This does not handle orientation changes after a track is published
  // (e.g. rotating a phone camera). A separate observer would be needed for that.
  createEffect(() => {
    const pub = publication()
    if (
      typeof pub?.dimensions?.width === 'number' &&
      typeof pub?.dimensions?.height === 'number'
    ) {
      setOrientation(pub.dimensions.width > pub.dimensions.height ? 'landscape' : 'portrait')
    }
  })

  return {
    publication,
    isMuted,
    isSubscribed,
    track,
    elementProps: () => ({
      ...options.props,
      ...{
        className: mediaTrack().className,
        'data-lk-local-participant': observerOptions.participant.isLocal,
        'data-lk-source': publication()?.source,
        ...(publication()?.kind === 'video' && { 'data-lk-orientation': orientation }),
      },
    }),
  }
}
