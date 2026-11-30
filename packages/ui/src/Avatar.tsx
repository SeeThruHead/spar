import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import * as Headless from "./headless/Avatar.ts"

export const Avatar = Effect.fn("Avatar")(
  function* (props: { readonly name: string; readonly src: string | null }) {
    const parts = yield* Headless.make(props)

    return { parts, src: props.src, failed: parts.failed }
  },
  Effect.map(
    View.of(({ parts, src, failed }) => (
      <span use={parts.part} class="spar-avatar">
        {src === null || failed ? (
          <span aria-hidden="true">{parts.initials}</span>
        ) : (
          <img use={parts.image} src={src} alt="" />
        )}
      </span>
    )),
  ),
  Props.of({ name: Schema.String, src: Schema.NullOr(Schema.String) }),
)
