// @livekit/components-react@2.0.4
// Apache-2.0

import type { Room } from "livekit-client";
import { Accessor, createContext, createMemo, useContext } from "solid-js";

/** @public */
export const RoomContext = createContext<Accessor<Room | undefined>>();

/**
 * Ensures that a room is provided via context.
 * If no room is provided, an error is thrown on access.
 * @public
 */
export function useRoomContext(): Accessor<Room> {
  const ctx = useContext(RoomContext);
  const memo = createMemo(() => {
    const ref = ctx?.();
    if (!ref) {
      throw new Error(
        "tried to access room context outside of livekit room component",
      );
    }
    return ref;
  });
  return memo;
}

/**
 * Returns the room context if it exists, otherwise undefined.
 * @public
 */
export function useMaybeRoomContext(): Accessor<Room | undefined> {
  const ctx = useContext(RoomContext);
  return () => ctx?.();
}

/**
 * Ensures that a room is provided, either via context or explicitly as a parameter.
 * If no room is provided, an error is thrown on access.
 * @public
 */
export function useEnsureRoom(
  room?: Accessor<Room | undefined>,
): Accessor<Room> {
  const context = useMaybeRoomContext();
  const memo = createMemo(() => {
    const ref = room?.() ?? context?.();
    if (!ref) {
      throw new Error(
        "No room provided, make sure you are inside a Room context or pass the room explicitly",
      );
    }
    return ref;
  });
  return memo;
}
