import { Handle, Overlay, Reactive } from "spar"
import type { Action, Element, Handler } from "spar"

export const MenuItemView = ({
  label,
  handle,
  onChoose,
  onKey,
}: {
  readonly label: string
  readonly handle: Handle.Handle
  readonly onChoose: Action
  readonly onKey: Handler<HTMLElementEventMap["keydown"]>
}) => (
  <li role="none">
    <button
      ref={handle}
      type="button"
      role="menuitem"
      tabIndex={-1}
      onClick={onChoose}
      onKeydown={onKey}
    >
      {label}
    </button>
  </li>
)

export const MenuListView = ({
  label,
  place,
  items,
}: {
  readonly label: string
  readonly place: Overlay.Placement
  readonly items: ReadonlyArray<Element>
}) => (
  <ul role="menu" class="spar-menu" aria-label={label} style={place}>
    {items}
  </ul>
)

export const MenuView = ({
  label,
  text,
  trigger,
  open,
  onToggle,
  list,
}: {
  readonly label: string
  readonly text: string
  readonly trigger: Handle.Handle
  readonly open: Reactive.Reactive<boolean>
  readonly onToggle: Action
  readonly list: Element
}) => (
  <span class="spar-menu-anchor">
    <button
      ref={trigger}
      type="button"
      class="spar-button spar-quiet"
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={onToggle}
    >
      {text}
    </button>
    {list}
  </span>
)
