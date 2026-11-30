import { Duration, Effect, Schema, pipe } from "effect"
import { Held, Props, View } from "spar"
import type { Element, Handler } from "spar"
import * as Headless from "./headless/PreviewCard.ts"

const Card = pipe(
  Effect.fn("PreviewPanel")(
    function* (props: { readonly content: Element; readonly card: Headless.PreviewCard }) {
      return { content: props.content, popup: yield* Headless.popup(props.card) }
    },
    Effect.map(
      View.of((props) => (
        <div use={props.popup} class="spar-popover">
          {props.content}
        </div>
      )),
    ),
    Props.of({ content: Props.Element, card: Headless.PreviewCard }),
  ),
  View.portal,
)

export const PreviewCard = Effect.fn("PreviewCard")(
  function* (props: {
    readonly text: string
    readonly href: string
    readonly content: Element
    readonly openAfter: Duration.Duration
    readonly closeAfter: Duration.Duration
    readonly onClick: Handler<HTMLElementEventMap["click"]>
    readonly open?: Held.Given<boolean>
  }) {
    const card = yield* Headless.make({
      openAfter: props.openAfter,
      closeAfter: props.closeAfter,
      open: props.open ?? null,
    })

    return {
      text: props.text,
      href: props.href,
      content: props.content,
      onClick: props.onClick,
      card,
      open: card.open,
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <a use={props.card.trigger} href={props.href} onClick={props.onClick}>
          {props.text}
        </a>
        {props.open ? <Card content={props.content} card={props.card} /> : null}
      </span>
    )),
  ),
  Props.of({
    text: Schema.String,
    href: Schema.String,
    content: Props.Element,
    openAfter: Schema.Duration,
    closeAfter: Schema.Duration,
    onClick: Props.Handler("click"),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
