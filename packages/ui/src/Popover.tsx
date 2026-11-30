import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Element } from "spar"
import * as Headless from "./headless/Popover.ts"

const Panel = pipe(
  Effect.fn("PopoverPanel")(
    function* (props: {
      readonly label: string
      readonly content: Element
      readonly popover: Headless.Popover
    }) {
      const popup = yield* Headless.popup(props.popover, { label: props.label })

      return { popup, content: props.content }
    },
    Effect.map(
      View.of(({ popup, content }) => (
        <div use={popup} class="spar-popover">
          {content}
        </div>
      )),
    ),
    Props.of({ label: Schema.String, content: Props.Element, popover: Headless.Popover }),
  ),
  View.portal,
)

export const Popover = Effect.fn("Popover")(
  function* (props: {
    readonly label: string
    readonly text: string
    readonly content: Element
    readonly open?: Held.Given<boolean>
  }) {
    const popover = yield* Headless.make({ open: props.open ?? null })

    return {
      label: props.label,
      text: props.text,
      content: props.content,
      popover,
      open: popover.open,
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <button use={props.popover.trigger} class="spar-button spar-quiet" aria-label={props.label}>
          {props.text}
        </button>
        {props.open ? (
          <Panel label={props.label} content={props.content} popover={props.popover} />
        ) : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    text: Schema.String,
    content: Props.Element,
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
