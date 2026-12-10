import { Effect, Stream, SubscriptionRef } from "effect"
import { Reactive } from "spar/render"

export const watched = <A, E, R>(initial: A, stream: Stream.Stream<A, E, R>) =>
  Reactive.fromStream(
    initial,
    Stream.catchCause(stream, () => Stream.empty),
  )

export const notice = Effect.gen(function* () {
  const text = yield* SubscriptionRef.make("")
  return {
    text: Reactive.fromRef(text),
    say: (message: string) => SubscriptionRef.set(text, message),
    clear: SubscriptionRef.set(text, ""),
  }
})
