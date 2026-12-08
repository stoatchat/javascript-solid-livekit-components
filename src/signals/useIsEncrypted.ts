// @livekit/components-react@2.0.4
// Apache-2.0

import { encryptionStatusObservable } from "@livekit/components-core";
import { Accessor } from "solid-js";
import { useEnsureParticipant, useEnsureRoom } from "../context";
import { useObservableState } from "./internal";

import { type Participant, LocalParticipant } from "livekit-client";

/**
 * @alpha
 */
export function useIsEncrypted(
  participant?: Accessor<Participant | undefined>,
): Accessor<boolean> {
  const p = useEnsureParticipant(participant);
  const room = useEnsureRoom();
  const isEncrypted = useObservableState(
    () => encryptionStatusObservable(room(), p()),
    () => {
      const part = p();
      if (part instanceof LocalParticipant) return part.isE2EEEnabled;
      else return part.isEncrypted;
    },
  );
  return isEncrypted;
}
