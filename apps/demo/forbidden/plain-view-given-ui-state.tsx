import { Effect, Schema } from "effect"
import { UiState, View } from "spar"

const Toggle = View.of((props: { readonly open: boolean }) => (
  <output>{props.open ? "open" : "closed"}</output>
))

export const Page = Effect.fn("Page")(
  function* () {
    return { open: yield* UiState.make("open", Schema.Boolean, false) }
  },
  Effect.map(({ open }) => <Toggle open={open} />),
)
