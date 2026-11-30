import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Element } from "spar"

export const Collapsible = Effect.fn("Collapsible")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly startsOpen: boolean
    readonly content: Element
  }) {
    const open = yield* UiState.make("open", Schema.Boolean, props.startsOpen)

    return {
      ...props,
      open: UiState.value(open),
      onToggle: UiState.update(open, (now) => !now),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-collapsible">
        <button
          type="button"
          aria-expanded={props.open}
          aria-controls={`${props.id}-content`}
          onClick={props.onToggle}
        >
          {props.label}
        </button>
        <div id={`${props.id}-content`} hidden={!props.open}>
          {props.content}
        </div>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    startsOpen: Schema.Boolean,
    content: Props.Element,
  }),
)
