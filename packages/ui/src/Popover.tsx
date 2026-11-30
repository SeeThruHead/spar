import { Handle, Overlay, Props, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action, Element } from "spar"

const Panel = pipe(
  Effect.fn("PopoverPanel")(
    function* (props: {
      readonly label: string
      readonly content: Element
      readonly anchor: Handle.Handle
      readonly onClose: Action
    }) {
      const panel = yield* Handle.make
      const place = yield* Overlay.position(props.anchor)

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })
      yield* Overlay.initialFocus(panel)

      return { label: props.label, place, panel, content: props.content }
    },
    Effect.map(
      View.of(({ label, place, panel, content }) => (
        <div
          ref={panel}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          class="spar-popover"
          style={place}
        >
          {content}
        </div>
      )),
    ),
    Props.of({
      label: Schema.String,
      content: Props.Element,
      anchor: Props.Handle,
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const Popover = Effect.fn("Popover")(
  function* (props: { readonly label: string; readonly text: string; readonly content: Element }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const trigger = yield* Handle.make

    return {
      ...props,
      trigger,
      open: UiState.value(open),
      onToggle: UiState.update(open, (shown) => !shown),
      onClose: [UiState.set(open, false), Handle.focus(trigger)],
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <button
          ref={props.trigger}
          type="button"
          class="spar-button spar-quiet"
          aria-label={props.label}
          aria-haspopup="dialog"
          aria-expanded={props.open}
          onClick={props.onToggle}
        >
          {props.text}
        </button>
        {props.open ? (
          <Panel
            label={props.label}
            content={props.content}
            anchor={props.trigger}
            onClose={props.onClose}
          />
        ) : null}
      </span>
    )),
  ),
  Props.of({ label: Schema.String, text: Schema.String, content: Props.Element }),
)
