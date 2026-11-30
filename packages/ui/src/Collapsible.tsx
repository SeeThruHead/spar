import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Element } from "spar"
import * as Headless from "./headless/Collapsible.ts"

export const Collapsible = Effect.fn("Collapsible")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly startsOpen: boolean
    readonly content: Element
    readonly open?: Held.Given<boolean>
  }) {
    const parts = yield* Headless.make({
      id: props.id,
      startsOpen: props.startsOpen,
      open: props.open ?? null,
    })

    return { label: props.label, content: props.content, parts }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-collapsible">
        <button use={props.parts.trigger}>{props.label}</button>
        <div use={props.parts.content}>{props.content}</div>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    startsOpen: Schema.Boolean,
    content: Props.Element,
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
