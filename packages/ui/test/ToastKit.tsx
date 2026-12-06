import { Effect } from "effect"
import { Reactive, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const Place = Effect.fn("Place")(
  function* ({ position }: { readonly position: Headless.Toast.Position }) {
    const parts = yield* Headless.Toast.make

    return {
      region: parts.region(position),
      text: Reactive.map(parts.at(position), (toasts) =>
        toasts.map(({ message }) => message).join(" "),
      ),
    }
  },
  Effect.map(View.of(({ region, text }) => <section use={region}>{text}</section>)),
)

export const Regions = Effect.fn("Regions")(
  function* () {
    const { show } = yield* Headless.Toast.Toasts

    return { onNotify: show({ message: "Hello", position: "top-center" }) }
  },
  Effect.map(
    View.of(({ onNotify }) => (
      <main>
        <button onClick={onNotify}>Notify</button>
        <Place position="top-left" />
        <Place position="top-center" />
        <Place position="top-right" />
        <Place position="bottom-left" />
        <Place position="bottom-center" />
        <Place position="bottom-right" />
      </main>
    )),
  ),
)
