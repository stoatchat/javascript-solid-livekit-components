# solid-livekit-components

[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-cc00ff.svg?style=for-the-badge&logo=pnpm)](https://pnpm.io/)

Solid.js components and reactive signal primitives for building voice and video
applications with [LiveKit](https://livekit.io).

This is a port of
[@livekit/components-react](https://www.npmjs.com/package/@livekit/components-react)
to Solid.js. React hooks become Solid signal primitives using the `create`
prefix. Context accessors use the `use` prefix, following Solid conventions.

---

## Installation

```bash
pnpm add solid-livekit-components livekit-client
```

---

## Quick start

The minimum setup to make remote participants audible in a voice channel:

```tsx
import {
  LiveKitRoom,
  RoomAudioRenderer,
  createConnectionState,
  ConnectionState,
} from "solid-livekit-components";
import { Show } from "solid-js";

function VoiceChannel() {
  return (
    <LiveKitRoom
      serverUrl="wss://your-livekit-server.example.com"
      token={yourParticipantToken}
      connect={true}
    >
      {/* Renders hidden <audio> elements for all remote participants */}
      <RoomAudioRenderer />

      {/* Your UI */}
      <VoiceUI />
    </LiveKitRoom>
  );
}

function VoiceUI() {
  const state = createConnectionState();

  return (
    <Show
      when={state() === ConnectionState.Connected}
      fallback={<p>Connecting...</p>}
    >
      <p>Connected to voice channel</p>
    </Show>
  );
}
```

---

## API reference

### Components

#### `<LiveKitRoom>`

Root provider for a LiveKit session. Creates a `Room`, connects to the server,
and provides the room instance via context to all descendant components.

```tsx
<LiveKitRoom
  serverUrl="wss://..."      // required: LiveKit server WebSocket URL
  token="eyJ..."             // required: participant JWT from your backend
  connect={true}             // optional: connect on mount (default: true)
  options={{ dynacast: true }} // optional: RoomOptions passed to Room constructor
  onConnected={(room) => {}} // optional: called when connected
  onDisconnected={() => {}}  // optional: called when disconnected
  onError={(err) => {}}      // optional: called on connection error
>
  {/* children have access to RoomContext */}
</LiveKitRoom>
```

#### `<RoomAudioRenderer>`

Attaches hidden `<audio>` elements for every subscribed remote audio track.
This is what makes remote participants audible. Place it once inside your
`<LiveKitRoom>` tree. Renders no visible UI.

```tsx
<LiveKitRoom ...>
  <RoomAudioRenderer />
  <YourUI />
</LiveKitRoom>
```

---

### Context accessors

#### `useRoomContext(): Room`

Returns the LiveKit `Room` from context. Throws if called outside
`<LiveKitRoom>`.

#### `useMaybeRoomContext(): Room | undefined`

Returns the `Room` from context, or `undefined` if not inside `<LiveKitRoom>`.

---

### Signal primitives

Signal primitives follow the `create` prefix convention used by the Solid.js
community for reactive primitives that return signals.

#### `createConnectionState(room?: Room): Accessor<ConnectionState>`

Reactive signal reflecting the room's current connection state. Updates
automatically on every state change.

```tsx
import { createConnectionState, ConnectionState } from "solid-livekit-components";
import { Show } from "solid-js";

function Status() {
  const state = createConnectionState();

  return (
    <Show when={state() === ConnectionState.Reconnecting}>
      <p>Reconnecting...</p>
    </Show>
  );
}
```

Possible values from `ConnectionState`:
- `ConnectionState.Disconnected`
- `ConnectionState.Connecting`
- `ConnectionState.Connected`
- `ConnectionState.Reconnecting`

---

## Naming conventions

| Pattern | Prefix | Example |
|---|---|---|
| Reactive signal primitives | `create` | `createConnectionState` |
| Context accessors | `use` | `useRoomContext` |
| Components | PascalCase | `LiveKitRoom`, `RoomAudioRenderer` |

This matches the conventions used by the broader Solid.js ecosystem. The `use`
prefix is reserved for primitives that depend on an owner context (matching
Solid's own `useContext`). Primitives that create and return reactive signals
use `create`, consistent with `createSignal`, `createMemo`, etc.

---

## Relationship to @livekit/components-core

This library imports directly from
[@livekit/components-core](https://www.npmjs.com/package/@livekit/components-core),
the framework-agnostic layer that LiveKit maintains for all framework ports. You
do not need to install `@livekit/components-core` separately; it is a dependency
of this package.

---

## Status

| Feature | Status |
|---|---|
| `<LiveKitRoom>` | Phase 1, available |
| `<RoomAudioRenderer>` | Phase 1, available |
| `createConnectionState` | Phase 1, available |
| `createLocalParticipant` | Phase 2, planned |
| `createRemoteParticipants` | Phase 2, planned |
| `createIsMuted` / `createIsSpeaking` | Phase 2, planned |
| `<MicrophoneButton>` / `<DisconnectButton>` | Phase 2, planned |
| `<VideoTrack>` / `<ScreenShareButton>` | Phase 3, planned |

---

## Contributing

This library is maintained as part of the [Stoat](https://stoat.chat) project.
Contributions are welcome. Please read the
[contribution guide](https://developers.stoat.chat/developing/contrib/) and
discuss larger changes in the development server before opening a PR.

---

## License

Apache 2.0 — see [LICENSE](./LICENSE).
