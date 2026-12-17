// @livekit/components-react@2.0.4
// Apache-2.0

import type { TrackIdentifier } from "@livekit/components-core";
import {
  getTrackByIdentifier,
  isLocal,
  log,
  setupMediaTrack,
} from "@livekit/components-core";
import {
  Accessor,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  untrack,
} from "solid-js";
import type { JSX } from "solid-js/jsx-runtime";

/** @public */
export interface UseMediaTrackOptions<T extends HTMLMediaElement> {
  element?: () => T | undefined;
  props?: JSX.HTMLAttributes<T>;
}

/**
 * @internal
 */
export function useMediaTrackBySourceOrName<T extends HTMLMediaElement>(
  observerOptions: Accessor<TrackIdentifier>,
  options: UseMediaTrackOptions<T> = {},
) {
  const [publication, setPublication] = createSignal(
    getTrackByIdentifier(observerOptions()),
  );

  /* eslint-disable solid/reactivity */
  // publication is used here for initial value, after that it is set by the effect below
  const [isMuted, setMuted] = createSignal(publication()?.isMuted);
  const [isSubscribed, setSubscribed] = createSignal(
    publication()?.isSubscribed,
  );
  const [track, setTrack] = createSignal(publication()?.track);
  /* eslint-enable solid/reactivity */

  const [orientation, setOrientation] = createSignal<"landscape" | "portrait">(
    "landscape",
  );
  let previousElement: HTMLMediaElement | undefined;

  const mediaTrack = createMemo(() => {
    // { className, trackObserver }
    return setupMediaTrack(observerOptions());
  });

  createEffect(() => {
    const subscription = mediaTrack().trackObserver.subscribe((publication) => {
      log.debug("update track", publication);
      setPublication(publication);
      setMuted(publication?.isMuted);
      setSubscribed(publication?.isSubscribed);
      setTrack(publication?.track);
    });

    onCleanup(() => subscription.unsubscribe());
  });

  createEffect(() => {
    const t = track();
    const el = options.element?.();
    if (t) {
      if (previousElement) {
        t.detach(previousElement);
      }
      // useTracks makes new refs on every room event, tracking them here
      // would re-attach the video and make it flash
      if (
        el &&
        !(
          untrack(() => isLocal(observerOptions().participant)) &&
          t.kind === "audio"
        )
      ) {
        console.info("attaching!");
        t.attach(el);
      }
    }
    previousElement = el;
    onCleanup(() => {
      if (previousElement) {
        t?.detach(previousElement);
      }
    });
  });

  createEffect(() => {
    // Set the orientation of the video track.
    // TODO: This does not handle changes in orientation after a track got published (e.g when rotating a phone camera from portrait to landscape).
    const pub = publication();
    if (
      typeof pub?.dimensions?.width === "number" &&
      typeof pub.dimensions?.height === "number"
    ) {
      const orientation_ =
        pub.dimensions.width > pub.dimensions.height ? "landscape" : "portrait";
      setOrientation(orientation_);
    }
  });

  return {
    publication,
    isMuted,
    isSubscribed,
    track,
    elementProps: () => ({
      ...options.props,
      ...{
        className: mediaTrack().className,
        "data-lk-local-participant": observerOptions().participant.isLocal,
        "data-lk-source": publication()?.source,
        ...(publication()?.kind === "video" && {
          "data-lk-orientation": orientation(),
        }),
      },
    }),
  };
}
