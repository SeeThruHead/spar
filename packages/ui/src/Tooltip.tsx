import { Effect, pipe, Schema } from "effect"
import { Part, Props, Reactive, View } from "spar"
import type { Handle, Held } from "spar"
import * as Headless from "./headless/Tooltip.ts"

const Bubble = pipe(
  Effect.fn("TooltipBubble")(
    function* (props: {
      readonly id: string
      readonly text: string
      readonly anchor: Handle.Handle
    }) {
      return { text: props.text, popup: yield* Headless.popup(props) }
    },
    Effect.map(
      View.of(({ text, popup }) => (
        <div use={popup} class="spar-tooltip">
          {text}
        </div>
      )),
    ),
    Props.of({ id: Schema.String, text: Schema.String, anchor: Props.Handle }),
  ),
  View.portal,
)

export const Tooltip = Schema.Struct({ trigger: Part.Part, bubble: Props.Element })

export type Tooltip = typeof Tooltip.Type

export const make = Effect.fnUntraced(function* (
  text: string,
  open: Held.Given<boolean> | null = null,
) {
  const { id, anchor, trigger, open: shown } = yield* Headless.make({ open })
  const tooltip: Tooltip = {
    trigger,
    bubble: yield* pipe(shown, Reactive.when(Bubble, { id, text, anchor })),
  }

  return tooltip
})
