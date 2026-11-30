import { Effect } from "effect"
import { Props, View } from "spar"
import type { App, Element } from "spar"
import { Direction } from "./roving.ts"
import type { Facing } from "./roving.ts"

export const DirectionProvider = <R = never,>(
  direction: Facing,
  content: Effect.Effect<Element, never, R>,
) =>
  Effect.fn("DirectionProvider")(
    function* (_props: App.NoProps) {
      return { direction, content: yield* content }
    },
    Effect.map(View.of((props) => <div dir={props.direction}>{props.content}</div>)),
    Effect.provideService(Direction, direction),
    Props.of({}),
  )
