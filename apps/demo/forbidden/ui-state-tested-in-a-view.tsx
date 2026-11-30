import { Effect, Schema } from "effect"
import { UiState, View } from "spar"

export const Menu = Effect.fn("Menu")(
  function* () {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    return { open }
  },
  Effect.map(View.of((props) => <p>{props.open ? <b>Open</b> : <i>Closed</i>}</p>)),
)
