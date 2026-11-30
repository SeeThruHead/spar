import { Effect } from "effect"
import { Part } from "spar"

export const Drawing = Effect.fn("Drawing")(
  function* () {
    return { canvas: yield* Part.host("canvas", () => Effect.void) }
  },
  Effect.map((props) => (
    <canvas use={props.canvas} onClick={Effect.log(props.canvas.element.width)} />
  )),
)
