import { Handle, Overlay, Reactive, UiState } from "spar"
import type { Action, Element, Handler } from "spar"

export const ComboboxOptionView = ({
  id,
  label,
  active,
  onChoose,
}: {
  readonly id: string
  readonly label: string
  readonly active: Reactive.Reactive<boolean>
  readonly onChoose: Action
}) => (
  <li id={id} role="option" aria-selected={active} onClick={onChoose}>
    {label}
  </li>
)

export const ComboboxListView = ({
  id,
  label,
  place,
  options,
}: {
  readonly id: string
  readonly label: string
  readonly place: Overlay.Placement
  readonly options: Element
}) => (
  <ul id={id} role="listbox" class="spar-menu spar-listbox" aria-label={label} style={place}>
    {options}
  </ul>
)

const typedInto =
  (onText: (text: string) => Action) =>
  (event: { readonly currentTarget: { readonly value: string } }) =>
    onText(event.currentTarget.value)

export const ComboboxView = (props: {
  readonly label: string
  readonly listId: string
  readonly name: string
  readonly value: Reactive.Reactive<string>
  readonly text: UiState.UiState<string>
  readonly input: Handle.Handle
  readonly open: Reactive.Reactive<boolean>
  readonly activeId: Reactive.Reactive<string | null>
  readonly onText: (given: string) => Action
  readonly onKey: Handler<HTMLElementEventMap["keydown"]>
  readonly list: Element
}) => (
  <span class="spar-anchor">
    <input
      ref={props.input}
      type="text"
      role="combobox"
      class="spar-combobox"
      aria-label={props.label}
      aria-autocomplete="list"
      aria-controls={props.listId}
      aria-expanded={props.open}
      aria-activedescendant={props.activeId}
      autocomplete="off"
      value={props.text}
      onInput={typedInto(props.onText)}
      onKeydown={props.onKey}
    />
    <input type="hidden" name={props.name} value={props.value} />
    {props.list}
  </span>
)
