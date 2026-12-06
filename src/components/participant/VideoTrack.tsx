// @livekit/components-react@2.0.4
// Apache-2.0

import type {
  ParticipantClickEvent,
  TrackReference,
} from "@livekit/components-core";
import { createVisibilityObserver } from "@solid-primitives/intersection-observer";
import { debounce } from "@solid-primitives/scheduled";
import { RemoteTrackPublication } from "livekit-client";
import { createEffect, createSignal, splitProps } from "solid-js";
import type { JSX } from "solid-js/jsx-runtime";
import { useEnsureTrackRef } from "../../context";
import { useMediaTrackBySourceOrName } from "../../signals/useMediaTrackBySourceOrName";

/** @public */
export interface VideoTrackProps extends JSX.VideoHTMLAttributes<HTMLVideoElement> {
  /** The track reference of the track to render. */
  trackRef?: TrackReference;
  onTrackClick?: (evt: ParticipantClickEvent) => void;
  onSubscriptionStatusChanged?: (subscribed: boolean) => void;
  manageSubscription?: boolean;
}

/**
 * The `VideoTrack` component is responsible for rendering participant video tracks like `camera` and `screen_share`.
 * This component must have access to the participant's context, or alternatively pass it a `Participant` as a property.
 *
 * @example
 * ```tsx
 * <VideoTrack trackRef={trackRef} />
 * ```
 * @see {@link @livekit/components-react#ParticipantTile | ParticipantTile}
 * @public
 */
export function VideoTrack(props: VideoTrackProps) {
  const [local, remote] = splitProps(props, [
    "trackRef",
    "onTrackClick",
    "onSubscriptionStatusChanged",
    "manageSubscription",
  ]);

  const trackReference = useEnsureTrackRef(() => local.trackRef);

  let mediaEl: HTMLVideoElement | undefined;

  const useVisibilityObserver = createVisibilityObserver({ threshold: 0.8 });
  const visible = useVisibilityObserver(() => mediaEl);

  const [maintainedVisibility, setMaintainedVisibility] =
    createSignal<boolean>();
  const updateVisibility = debounce(
    (vis: boolean) => setMaintainedVisibility(vis),
    3000,
  );
  createEffect(() => updateVisibility(visible()));

  createEffect(() => {
    const ref = trackReference();
    if (
      local.manageSubscription &&
      ref.publication instanceof RemoteTrackPublication &&
      maintainedVisibility() === false &&
      visible() === false
    ) {
      ref.publication.setSubscribed(false);
    }
  });

  createEffect(() => {
    const ref = trackReference();
    if (
      local.manageSubscription &&
      ref.publication instanceof RemoteTrackPublication &&
      visible()
    ) {
      ref.publication.setSubscribed(true);
    }
  });

  const { elementProps, publication, isSubscribed } =
    useMediaTrackBySourceOrName(trackReference, {
      element: () => mediaEl,
      props: remote,
    });

  createEffect(() => {
    local.onSubscriptionStatusChanged?.(!!isSubscribed());
  });

  const clickHandler = (evt: MouseEvent) => {
    (remote.onClick as (evt: MouseEvent) => void)?.(evt);
    local.onTrackClick?.({
      participant: trackReference().participant,
      track: publication(),
    });
  };

  return (
    <video
      ref={mediaEl}
      {...elementProps()}
      muted={true}
      onClick={clickHandler}
    />
  );
}
