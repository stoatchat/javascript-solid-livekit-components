// @livekit/components-react@2.9.15
// Apache-2.0

import {
  type SetMediaDeviceOptions,
  createMediaDeviceObserver,
  setupDeviceSelector,
} from "@livekit/components-core";
import { LocalAudioTrack, LocalVideoTrack, Room } from "livekit-client";
import { filter } from "rxjs";
import { Accessor, createMemo } from "solid-js";
import { useMaybeRoomContext } from "../context";
import { useObservableState } from "./internal";

/** @public */
export interface UseMediaDeviceSelectProps {
  kind: MediaDeviceKind;
  room?: Accessor<Room | undefined>;
  track?: Accessor<LocalAudioTrack | LocalVideoTrack | undefined>;
  /**
   * this will call getUserMedia if the permissions are not yet given to enumerate the devices with device labels.
   * in some browsers multiple calls to getUserMedia result in multiple permission prompts.
   * It's generally advised only flip this to true, once a (preview) track has been acquired successfully with the
   * appropriate permissions.
   *
   * @see {@link MediaDeviceMenu}
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/enumerateDevices | MDN enumerateDevices}
   */
  requestPermissions?: boolean;
  /**
   * this callback gets called if an error is thrown when failing to select a device and also if a user
   * denied permissions, eventhough the `requestPermissions` option is set to `true`.
   * Most commonly this will emit a MediaDeviceError
   */
  onError?: (e: Error) => void;
}

/**
 * The `useMediaDeviceSelect` hook is used to implement the `MediaDeviceSelect` component and
 * returns o.a. the list of devices of a given kind (audioinput or videoinput), the currently active device
 * and a function to set the the active device.
 *
 * @example
 * ```tsx
 * const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({kind: 'audioinput'});
 * ```
 * @public
 */
export function useMediaDeviceSelect({
  kind,
  room,
  track,
  requestPermissions,
  onError,
}: UseMediaDeviceSelectProps): {
  devices: Accessor<MediaDeviceInfo[]>;
  className: Accessor<string>;
  activeDeviceId: Accessor<string>;
  setActiveMediaDevice: (
    id: string,
    options?: SetMediaDeviceOptions | undefined,
  ) => Promise<void>;
} {
  const roomContext = useMaybeRoomContext();
  const roomFallback = createMemo(
    () => room?.() ?? roomContext() ?? new Room(),
  );

  const devices = useObservableState(
    () => createMediaDeviceObserver(kind, onError, requestPermissions),
    () => [] as MediaDeviceInfo[],
  );

  const deviceSelector = createMemo(() =>
    setupDeviceSelector(kind, roomFallback(), track?.()),
  );

  // Active device management: the selector's observable pushes the room's
  // ActiveDeviceChanged events; `useObservableState` seeds it lazily with the
  // room's current selection so the id is correct at (re)subscribe time.
  const activeDeviceId = useObservableState(
    () => deviceSelector().activeDeviceObservable.pipe(filter((id) => !!id)),
    () => roomFallback().getActiveDevice(kind) ?? "default",
  );

  return {
    devices,
    className: () => deviceSelector().className,
    activeDeviceId,
    setActiveMediaDevice: (
      ...args: Parameters<
        ReturnType<typeof deviceSelector>["setActiveMediaDevice"]
      >
    ) => deviceSelector().setActiveMediaDevice(...args),
  };
}
