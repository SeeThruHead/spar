import { Duration, Effect, pipe } from "effect"
import { Props, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const OwnCardPanel = pipe(
  Effect.fn("OwnCardPanel")(
    function* ({ card }: { readonly card: Headless.PreviewCard.PreviewCard }) {
      return { popup: yield* Headless.PreviewCard.popup(card, { label: "About Spar" }) }
    },
    Effect.map(View.of((props) => <div use={props.popup}>A UI framework</div>)),
    Props.of({ card: Headless.PreviewCard.PreviewCard }),
  ),
  View.portal,
)

export const OwnCard = Effect.fn("OwnCard")(
  function* () {
    const card = yield* Headless.PreviewCard.make({
      open: null,
      openAfter: Duration.zero,
      closeAfter: Duration.zero,
    })

    return { card, open: card.open }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <a use={props.card.trigger} href="/spar">
          Spar
        </a>
        {props.open ? <OwnCardPanel card={props.card} /> : null}
      </main>
    )),
  ),
)

export const OwnAvatar = Effect.fn("OwnAvatar")(
  function* () {
    return yield* Headless.Avatar.make({ name: "Grace Hopper", namedBy: "image" })
  },
  Effect.map(
    View.of((props) => (
      <main>
        <span use={props.part} data-testid="avatar">
          {props.failed ? (
            <span aria-hidden="true">{props.initials}</span>
          ) : (
            <img use={props.image} src="/grace.png" alt="Grace Hopper" />
          )}
        </span>
      </main>
    )),
  ),
)
