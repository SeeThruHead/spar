import { Effect, Schema } from "effect"
import { Props } from "spar"

export const Label = Effect.fn("Label")(
  (props: { readonly text: string }) => Effect.succeed(props),
  Effect.map(({ text }) => <p>{text}</p>),
  Props.of({ text: Schema.Int }),
)
