# CLAUDE.md — javascript-solid-livekit-components

AI context file for this repository. Read this before writing or editing any code.

---

## What this repo is

A Solid.js port of `@livekit/components-react`. It provides context providers,
reactive signals, and UI components for building LiveKit-powered voice and video
interfaces in Solid applications.

The upstream React library lives at:
https://github.com/livekit/components-js/tree/main/packages/react

This repo tracks it loosely. The source version annotation on each file (e.g.
`// @livekit/components-react@2.0.4`) records which upstream version the port
was based on.

---

## Stack

- Solid.js — NOT React. Do not use React hooks, patterns, or mental models.
- TypeScript
- pnpm
- Vite + vite-plugin-solid
- `@livekit/components-core` — shared framework-agnostic primitives (RxJS observables, setup helpers)
- `livekit-client` — LiveKit SDK

---

## Repo layout

```
src/
  context/          Solid context providers and accessor hooks
  signals/          Reactive signal hooks (use* prefix throughout)
    internal/       Low-level primitives; useObservableState lives here
  components/       UI components
    participant/    Per-participant sub-components
```

---

## Critical Solid.js patterns — read carefully

This section documents the most common mistakes when porting from React.
Every bug found in this codebase to date has been one of the three classes below.

### 1. Never pass a dependency array to createEffect or createMemo

Solid does NOT accept a dependency array. Both APIs ignore a second argument
entirely and emit no warning. This is the most dangerous React habit to carry
over because the code appears to work but reactive updates silently stop firing.

```ts
// WRONG — Solid ignores [room(), sources_()]
createEffect(() => { ... }, [room(), sources_()])

// RIGHT — Solid tracks any signal read inside the effect body automatically
createEffect(() => {
  const r = room()   // reading r here registers the dependency
  const s = sources_()
  ...
})
```

The same applies to createMemo:

```ts
// WRONG
const obs = createMemo(() => createObserver(p), [p])

// RIGHT
const obs = createMemo(() => createObserver(p))
```

### 2. Use onCleanup for teardown, not return values

In React, returning a function from useEffect registers it as cleanup.
Solid ignores returned values from createEffect entirely.
This means every subscription that uses the React pattern leaks and never unsubscribes.

```ts
// WRONG — subscription leaks forever
createEffect(() => {
  const sub = observable.subscribe(handler)
  return () => sub.unsubscribe()   // Solid ignores this
})

// RIGHT
import { onCleanup } from 'solid-js'

createEffect(() => {
  const sub = observable.subscribe(handler)
  onCleanup(() => sub.unsubscribe())
})
```

`onCleanup` runs when the effect re-runs (before the next run) and when the
reactive scope is disposed. It is the correct way to clean up any resource
registered inside a reactive scope.

### 3. RoomContext holds Accessor<Room | undefined>, not Room directly

```ts
// The context value is a signal getter, so you must call it to get Room.
const room = useEnsureRoom()   // returns () => Room
const r = room()               // this is the Room instance
```

This means effects that use the room must read `room()` inside the effect body
so Solid can track it reactively.

### 4. Other React patterns that do not exist in Solid

| React               | Solid equivalent                        |
|---------------------|-----------------------------------------|
| useRef              | plain `let` variable                    |
| useCallback         | not needed; functions are not recreated |
| conditional JSX     | `<Show when={...}>`                     |
| list rendering      | `<For each={...}>`                      |
| useContext          | `useContext(MyContext)`                 |

### 5. Use relative imports

Absolute imports like `from 'src/signals'` break outside of the dev environment.
Always use relative paths: `from '../signals'`, `from './internal'`, etc.

---

## Naming conventions

- Signal hooks use the `use` prefix: `useIsMuted`, `useTracks`, `useEnsureRoom`
- Do not use the `create` prefix for hooks (that is reserved for Solid primitives)
- Context exports follow the pattern: `FooContext`, `useFooContext`,
  `useMaybeFooContext`, `useEnsureFoo`

---

## Observable bridging pattern

`@livekit/components-core` exposes RxJS observables. The bridge to Solid signals
is `useObservableState` in `src/signals/internal/useObservableState.ts`.

```ts
// Pattern used throughout this repo
const observable = createMemo(() => createSomeObserver(participant))
const value = useObservableState(observable(), initialValue)
```

`useObservableState` subscribes inside a `createEffect` and cleans up with
`onCleanup`. Do not subscribe to observables directly in components or signals
unless you are also calling `onCleanup`.

---

## What is not yet ported

The following components and signals exist in `@livekit/components-react` but
are missing here. Check `src/components/index.ts` for the current TODO list.

**High priority (needed for basic voice UI):**
- `useParticipants` / `useRemoteParticipants` / `useLocalParticipant`
- `ParticipantTile`
- `ControlBar` with `MicrophoneButton` and `DisconnectButton`
- `useParticipantPermissions`

**Lower priority:**
- Chat components
- `FocusLayout` / `GridLayout`
- Pin context and feature context (stubs exist in `src/context/index.ts`)

---

## Commands

```bash
pnpm install       # install dependencies
pnpm build         # build to dist/
pnpm dev           # watch mode
```

---

## What to leave alone

- `src/context/room-context.ts` — the Accessor wrapping is intentional
- `src/signals/internal/useObservableState.ts` — the single source of truth
  for observable bridging; changes here affect every signal in the repo
- Version annotation comments (`// @livekit/components-react@2.0.4`) — keep
  these on every file so the upstream diff is traceable

---

## Upstream reference

When porting a new component or signal, start from the React source at the
version annotated in the file you are working near. Then apply the translation
rules in this file and in `PORTING.md`.

The core observable helpers (`setupMediaTrack`, `trackReferencesObservable`,
etc.) are already Solid-compatible because they live in `@livekit/components-core`
and do not depend on React.
