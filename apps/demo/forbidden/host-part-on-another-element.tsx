import { Effect } from "effect"
import { Part } from "spar"

export const Drawing = Effect.fn("Drawing")(
  function* () {
    return { canvas: yield* Part.host("canvas", () => Effect.void) }
  },
  Effect.map((props) => <div use={props.canvas} />),
)
