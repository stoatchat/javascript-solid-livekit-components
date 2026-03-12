// @livekit/components-react@2.0.4
// Apache-2.0

import {
  createEffect,
  createSignal,
  onCleanup,
  type ParentComponent,
} from 'solid-js'
import {
  Room,
  type RoomConnectOptions,
  type RoomOptions,
} from 'livekit-client'
import { RoomContext } from '../context/room-context'

/** @public */
export interface LiveKitRoomProps {
  /**
   * WebSocket URL of the LiveKit server.
   * Example: "wss://my-project.livekit.cloud"
   */
  serverUrl: string

  /**
   * Participant access token (JWT) obtained from your backend.
   * Encodes the room name, participant identity, and permissions.
   */
  token: string

  /**
   * Whether to connect immediately on mount.
   * Set to false to defer connection until the user explicitly joins.
   * Defaults to true.
   */
  connect?: boolean

  /**
   * LiveKit Room configuration options passed to the Room constructor.
   * These are constructor-time options and are not reactive.
   * @see https://docs.livekit.io/client-sdk-js/interfaces/RoomOptions.html
   */
  options?: RoomOptions

  /**
   * Options passed to room.connect().
   * @see https://docs.livekit.io/client-sdk-js/interfaces/RoomConnectOptions.html
   */
  connectOptions?: RoomConnectOptions

  /**
   * Called when the room has successfully connected.
   */
  onConnected?: (room: Room) => void

  /**
   * Called when the room disconnects for any reason.
   */
  onDisconnected?: () => void

  /**
   * Called when a connection error occurs.
   */
  onError?: (error: Error) => void
}

/**
 * `LiveKitRoom` is the root component for any LiveKit voice or video UI.
 * It creates a `Room` instance, connects to the LiveKit server, and provides
 * the room to all descendant components via `RoomContext`.
 *
 * The context value is an `Accessor<Room | undefined>` consistent with the
 * pattern used throughout this library. Descendants access it via
 * `useRoomContext()` or `useMaybeRoomContext()` from `../context/room-context`.
 *
 * @example
 * ```tsx
 * <LiveKitRoom
 *   serverUrl="wss://your-livekit-server.example.com"
 *   token={participantToken}
 *   connect={true}
 * >
 *   <RoomAudioRenderer />
 *   <YourVoiceUI />
 * </LiveKitRoom>
 * ```
 *
 * @public
 */
export const LiveKitRoom: ParentComponent<LiveKitRoomProps> = (props) => {
  // RoomOptions are constructor-time config; we do not reactively recreate
  // the Room if options change after mount.
  const room = new Room(props.options)

  // The context value is a signal accessor, matching the Accessor<Room | undefined>
  // type expected by RoomContext. We expose the room immediately rather than
  // waiting for connection so that descendants can observe the connecting state.
  const [roomSignal, setRoomSignal] = createSignal<Room | undefined>(undefined)

  // Track connection to avoid duplicate connect calls if props update.
  let connecting = false

  createEffect(() => {
    const shouldConnect = props.connect !== false
    const { serverUrl, token } = props

    if (shouldConnect && serverUrl && token && !connecting) {
      connecting = true
      // Expose the room to context before connecting so that descendants
      // can render a connecting state.
      setRoomSignal(() => room)

      room
        .connect(serverUrl, token, props.connectOptions)
        .then(() => {
          props.onConnected?.(room)
        })
        .catch((err: Error) => {
          connecting = false
          setRoomSignal(undefined)
          props.onError?.(err)
        })
    }
  })

  onCleanup(() => {
    room.disconnect()
    setRoomSignal(undefined)
    props.onDisconnected?.()
  })

  return (
    <RoomContext.Provider value={roomSignal}>
      {props.children}
    </RoomContext.Provider>
  )
}
