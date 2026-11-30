import { Array, Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"

const firstOf = (word: string): string => Array.fromIterable(word).slice(0, 1).join("")

export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter((word) => word !== "")
    .filter((_, index, words) => index === 0 || index === words.length - 1)
    .map((word) => firstOf(word).toUpperCase())
    .join("")

export const Avatar = Effect.fn("Avatar")(
  function* (props: { readonly name: string; readonly src: string | null }) {
    const failed = yield* UiState.make("failed", Schema.Boolean, false)

    return { ...props, failed: UiState.value(failed), onFail: UiState.set(failed, true) }
  },
  Effect.map(
    View.of(({ name, src, failed, onFail }) => (
      <span class="spar-avatar" role="img" aria-label={name}>
        {src === null || failed ? (
          <span aria-hidden="true">{initialsOf(name)}</span>
        ) : (
          <img src={src} alt="" onError={onFail} />
        )}
      </span>
    )),
  ),
  Props.of({ name: Schema.String, src: Schema.NullOr(Schema.String) }),
)
