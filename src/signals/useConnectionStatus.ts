// @livekit/components-react@2.0.4
// Apache-2.0

import { connectionStateObserver } from "@livekit/components-core";
import { Accessor } from "solid-js";
import { useEnsureRoom } from "../context";
import { useObservableState } from "./internal";

import type { ConnectionState, Room } from "livekit-client";

/**
 * The `useConnectionState` hook allows you to simply implement your own `ConnectionState` component.
 *
 * @example
 * ```tsx
 * const connectionState = useConnectionState(() => room);
 * ```
 * @public
 */
export function useConnectionState(
  room?: Accessor<Room | undefined>,
): Accessor<ConnectionState> {
  // passed room takes precedence, if not supplied get current room context
  const r = useEnsureRoom(room);
  const connectionState = useObservableState(
    () => connectionStateObserver(r()),
    () => r().state,
  );
  return connectionState;
}
