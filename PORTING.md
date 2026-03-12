# PORTING.md — Porting @livekit/components-react to Solid.js

This document records the systematic translation patterns used when porting
hooks and components from `@livekit/components-react` to this Solid.js library.
Read this before porting any new file. It will save you from repeating bugs
already found and fixed.

---

## The three-layer architecture

The upstream LiveKit components stack has three layers:

```
livekit-client          raw Room/Participant/Track SDK, framework-agnostic
@livekit/components-core  RxJS observables wrapping SDK events, framework-agnostic
@livekit/components-react  React hooks consuming core observables
solid-livekit-components   THIS LIBRARY: Solid signals consuming core observables
```

Key point: we share `@livekit/components-core` with the React library. Do not
reimplement what core already provides. Use `connectionStateObserver`,
`mutedObserver`, `participantObserver` etc. from core rather than subscribing to
raw `livekit-client` Room events directly.

---

## Source version annotation

Every ported file carries a version comment at the top:

```typescript
// @livekit/components-react@2.0.4
// Apache-2.0
```

When the upstream React library releases a new version, check the changelog and
update ported files that have changed. The version comment is your diff anchor.

---

## Translation patterns

### 1. useState + useEffect becomes createSignal + useObservableState

The most common pattern in the React library is:

```typescript
// React
const [state, setState] = React.useState(initialValue)
React.useEffect(() => {
  const sub = someObservable.subscribe(setState)
  return () => sub.unsubscribe()
}, [someObservable])
return state
```

In Solid, use `useObservableState` from `./internal/useObservableState`:

```typescript
// Solid
const observable = createMemo(() => someObservable)
return useObservableState(observable(), initialValue)
```

`useObservableState` handles the subscription and cleanup internally. Use it
for every observable-to-signal conversion.

### 2. NEVER pass a dependency array to createEffect

This is the most critical bug to avoid. React's `useEffect` accepts a
dependency array as its second argument. Solid's `createEffect` does NOT.
Solid tracks reactive dependencies automatically by reading signals inside the
effect body.

```typescript
// WRONG — Solid silently ignores the second argument.
// The effect runs once and never re-runs when dep changes.
createEffect(() => {
  doSomethingWith(dep)
}, [dep])

// CORRECT — Solid tracks dep automatically because it is read inside the effect.
createEffect(() => {
  doSomethingWith(dep())
})
```

If you need an effect to re-run when a derived value changes, wrap it in
`createMemo` first and read the memo inside the effect:

```typescript
const observable = createMemo(() => mutedObserver(trackRef))
createEffect(() => {
  const sub = observable().subscribe(handler)
  onCleanup(() => sub.unsubscribe())
})
```

### 3. RoomContext holds Accessor<Room | undefined>, not Room

In this library, `RoomContext` is typed as `createContext<Accessor<Room | undefined>>`.
This means the context value is a signal getter function, not the Room directly.

```typescript
// Accessing the room from context — note the double call ()()
const roomAccessor = useRoomContext()  // returns Accessor<Room | undefined>
const room = roomAccessor()            // call it to get the Room value

// useEnsureRoom wraps this pattern and throws if no room is available
const r = useEnsureRoom()   // returns () => Room (throws if undefined)
const room = r()            // call to get the Room
```

When you port a React hook that calls `useRoomContext()` and uses the result
directly, wrap the usage in a `createMemo` or read it inside a reactive context:

```typescript
// React
const room = useRoomContext()
const observable = connectionStateObserver(room)

// Solid
const r = useEnsureRoom()
const observable = createMemo(() => connectionStateObserver(r()))
return useObservableState(observable(), r().state)
```

### 4. useRef becomes a plain variable

React requires `useRef` because component functions re-run on every render.
Solid component functions run once. DOM refs are just variables:

```typescript
// React
const mediaEl = React.useRef<HTMLAudioElement>(null)
return <audio ref={mediaEl} />

// Solid
let mediaEl: HTMLAudioElement | undefined
return <audio ref={mediaEl} />
```

### 5. useCallback is not needed

Solid components run once. Functions defined inside a component do not need to
be wrapped in `useCallback` to maintain stable references. Just define them:

```typescript
// React
const handleClick = React.useCallback(() => { ... }, [dep])

// Solid
const handleClick = () => { ... }
```

### 6. Conditional rendering uses Show and Switch, not ternaries with components

```tsx
// React
return isConnected ? <ConnectedUI /> : <Spinner />

// Solid
return (
  <Show when={isConnected()} fallback={<Spinner />}>
    <ConnectedUI />
  </Show>
)
```

### 7. Lists use For with keyed items, not Array.map

```tsx
// React
return tracks.map(t => <TrackTile key={t.sid} track={t} />)

// Solid
return (
  <For each={tracks()}>
    {(t) => <TrackTile track={t} />}
  </For>
)
```

`<For>` uses referential equality on list items by default. If items are
plain objects that get recreated on each update, use `reconcile` from
`solid-js/store` to diff them before setting store state.

---

## Import paths

Always use relative imports. The following absolute import was found in the
original codebase and is a bug — it breaks outside the local dev environment:

```typescript
// WRONG
import { useMediaDeviceSelect } from 'src/signals'

// CORRECT
import { useMediaDeviceSelect } from '../../signals'
```

---

## Context file naming

The context files use kebab-case (`room-context.ts`, `participant-context.ts`,
`track-reference-context.ts`). New context files should follow this convention.

---

## What is still missing (as of March 2026)

Components needed before the library can be considered feature-complete for
Stoat's voice channel use case:

| Component / Signal | Priority | Notes |
|---|---|---|
| `LiveKitRoom` | Done | Root provider |
| `RoomAudioRenderer` | Done | Makes participants audible |
| `useParticipants` | High | List of all participants |
| `useLocalParticipant` | High | Local mic/camera controls |
| `useRemoteParticipants` | High | Remote participant list |
| `useIsSpeaking` | High | Voice activity indicator |
| `MicrophoneButton` | High | Toggle local mic |
| `DisconnectButton` | High | Leave channel |
| `VideoTrack` | Medium | Video rendering (component exists, needs review) |
| `ScreenShareButton` | Medium | Screenshare toggle |
| `ParticipantTile` | Medium | Participant card composing video and indicators |
| `ConnectionStateToast` | Low | Reconnection feedback |
| `GridLayout` / `FocusLayout` | Low | Layout prefabs |

---

## Running the dev environment

```bash
pnpm install
pnpm build       # compile the library
cd dev
pnpm dev         # run the example app at localhost:5173
```

The `dev/` folder contains a minimal Solid app for testing components in
isolation. Add new components there before submitting a PR.
