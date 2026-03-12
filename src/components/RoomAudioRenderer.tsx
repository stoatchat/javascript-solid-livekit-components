// @livekit/components-react@2.0.4
// Apache-2.0

import { For, type Component } from 'solid-js'
import { Track } from 'livekit-client'
import { AudioTrack } from './participant/AudioTrack'
import { useTracks } from '../signals/useTracks'

/**
 * `RoomAudioRenderer` renders a hidden `<audio>` element for every subscribed
 * remote audio track in the current room, making remote participants audible.
 *
 * Place it once inside your `<LiveKitRoom>` tree. It renders no visible UI.
 *
 * @example
 * ```tsx
 * <LiveKitRoom ...>
 *   <RoomAudioRenderer />
 *   <YourVoiceUI />
 * </LiveKitRoom>
 * ```
 *
 * @public
 */
export const RoomAudioRenderer: Component = () => {
  const tracks = useTracks([
    Track.Source.Microphone,
    Track.Source.ScreenShareAudio,
  ])

  return (
    <For each={tracks()}>
      {(trackRef) => (
        <AudioTrack
          trackRef={trackRef}
          style={{ display: 'none' }}
        />
      )}
    </For>
  )
}
