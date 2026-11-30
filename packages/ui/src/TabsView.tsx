import { Handle, Reactive } from "spar"
import type { Element, Handler } from "spar"

export const TabView = (props: {
  readonly id: string
  readonly title: string
  readonly handle: Handle.Handle
  readonly selected: Reactive.Reactive<boolean>
  readonly tabIndex: Reactive.Reactive<number>
  readonly onSelect: Handler<HTMLElementEventMap["click"]>
  readonly onKey: Handler<HTMLElementEventMap["keydown"]>
}) => (
  <button
    ref={props.handle}
    type="button"
    role="tab"
    id={`${props.id}-tab`}
    aria-controls={`${props.id}-panel`}
    aria-selected={props.selected}
    tabIndex={props.tabIndex}
    onClick={props.onSelect}
    onKeydown={props.onKey}
  >
    {props.title}
  </button>
)

export const TabPanelView = ({
  id,
  hidden,
  content,
}: {
  readonly id: string
  readonly hidden: Reactive.Reactive<boolean>
  readonly content: Element
}) => (
  <div
    role="tabpanel"
    id={`${id}-panel`}
    aria-labelledby={`${id}-tab`}
    hidden={hidden}
    tabIndex={0}
  >
    {content}
  </div>
)

export const TabsView = ({
  label,
  tabs,
  panels,
}: {
  readonly label: string
  readonly tabs: ReadonlyArray<Element>
  readonly panels: ReadonlyArray<Element>
}) => (
  <div class="spar-tabs">
    <div role="tablist" aria-label={label}>
      {tabs}
    </div>
    {panels}
  </div>
)
