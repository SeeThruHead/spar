import { Handle, Overlay, Reactive } from "spar"
import type { Action, Element } from "spar"

export const DatePickerPanelView = ({
  label,
  place,
  calendar,
}: {
  readonly label: string
  readonly place: Overlay.Placement
  readonly calendar: Element
}) => (
  <div role="dialog" aria-label={label} class="spar-popover spar-date-panel" style={place}>
    {calendar}
  </div>
)

export const DatePickerView = (props: {
  readonly label: string
  readonly name: string
  readonly value: Reactive.Reactive<string>
  readonly shown: Reactive.Reactive<string>
  readonly named: Reactive.Reactive<string>
  readonly trigger: Handle.Handle
  readonly open: Reactive.Reactive<boolean>
  readonly onToggle: Action
  readonly panel: Element
}) => (
  <span class="spar-anchor">
    <span class="spar-date-label" aria-hidden="true">
      {props.label}
    </span>{" "}
    <button
      ref={props.trigger}
      type="button"
      class="spar-button spar-quiet"
      aria-label={props.named}
      aria-haspopup="dialog"
      aria-expanded={props.open}
      onClick={props.onToggle}
    >
      {props.shown}
    </button>
    <input type="hidden" name={props.name} value={props.value} />
    {props.panel}
  </span>
)
