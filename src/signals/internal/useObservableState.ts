// @livekit/components-react@2.0.4
// Apache-2.0

// @ts-ignore
import type { Observable } from 'rxjs'
import { createEffect, createSignal, onCleanup } from 'solid-js'

/**
 * @internal
 *
 * Subscribes to an RxJS observable and returns a Solid signal that reflects
 * the latest emitted value.
 *
 * Subscription cleanup is handled via onCleanup, which runs when the
 * enclosing reactive scope is disposed. This is the correct Solid pattern.
 *
 * NOTE: Do not pass a dependency array as the second argument to createEffect.
 * Solid does not accept one and silently ignores it. Reactive re-runs are
 * triggered automatically by reading signals inside the effect body.
 */
export function useObservableState<T>(observable: Observable<T> | undefined, startWith: T) {
  const [state, setState] = createSignal<T>(startWith)

  createEffect(() => {
    // Observable state does not run in SSR.
    if (typeof window === 'undefined' || !observable) return

    const subscription = observable.subscribe(setState)

    // onCleanup is the correct way to register teardown logic in Solid.
    // Returning a function from createEffect is a React pattern that Solid
    // ignores entirely, causing subscription leaks.
    onCleanup(() => subscription.unsubscribe())
  })

  return state
}
