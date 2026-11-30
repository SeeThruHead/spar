import { Effect } from "effect"

export const Badge = Effect.fn("Badge")(
  function* (props: { readonly unread: boolean }) {
    return yield* Effect.succeed(props)
  },
  Effect.map(({ unread }) => <p>{unread ? <b>New</b> : <i>Read</i>}</p>),
)
