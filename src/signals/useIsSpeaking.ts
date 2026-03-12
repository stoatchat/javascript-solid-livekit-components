// @livekit/components-react@2.0.4
// Apache-2.0

import { createIsSpeakingObserver } from '@livekit/components-core'
import { useEnsureParticipant } from '../context'
import { useObservableState } from './internal'
import { createMemo } from 'solid-js'

import type { Participant } from 'livekit-client'
import type { Observable } from 'rxjs'

/**
 * The `useIsSpeaking` hook returns a reactive signal indicating whether the
 * participant is currently speaking.
 *
 * @example
 * ```tsx
 * const isSpeaking = useIsSpeaking(participant);
 *
 * <Show when={isSpeaking()}>
 *   <SpeakingIndicator />
 * </Show>
 * ```
 * @public
 */
export function useIsSpeaking(participant?: Participant) {
  const p = useEnsureParticipant(participant)

  // createMemo with no dependency array — Solid tracks p reactively.
  // The previous code passed [p] as a second argument to createMemo,
  // which Solid silently ignores.
  const observable = createMemo(() => createIsSpeakingObserver(p) as unknown as Observable<boolean>)

  return useObservableState(observable(), p.isSpeaking)
}
