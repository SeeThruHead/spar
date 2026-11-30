import { Handle, Overlay, Props, Reactive, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action, Element } from "spar"
import { PopoverPanelView, PopoverView } from "./PopoverView.tsx"

const Panel = pipe(
  Effect.fn("PopoverPanel")(
    function* ({
      label,
      content,
      anchor,
      onClose,
    }: {
      readonly label: string
      readonly content: Element
      readonly anchor: Handle.Handle
      readonly onClose: Action
    }) {
      const panel = yield* Handle.make
      const place = yield* Overlay.position(anchor)

      yield* Overlay.dismissable({ onDismiss: onClose, anchor })
      yield* Overlay.initialFocus(panel)

      return { label, place, panel, content }
    },
    Effect.map(PopoverPanelView),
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
    const panel = yield* pipe(
      open,
      Reactive.when(Panel, {
        label: props.label,
        content: props.content,
        anchor: trigger,
        onClose: [UiState.set(open, false), Handle.focus(trigger)],
      }),
    )

    return {
      label: props.label,
      text: props.text,
      trigger,
      open,
      onToggle: UiState.update(open, (shown) => !shown),
      panel,
    }
  },
  Effect.map(PopoverView),
  Props.of({ label: Schema.String, text: Schema.String, content: Props.Element }),
)
