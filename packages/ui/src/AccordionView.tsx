import { Handle, Reactive } from "spar"
import type { Action, Element, Handler } from "spar"

export const SectionView = ({
  id,
  title,
  content,
  handle,
  open,
  closed,
  onToggle,
  onKey,
}: {
  readonly id: string
  readonly title: string
  readonly content: Element
  readonly handle: Handle.Handle
  readonly open: Reactive.Reactive<boolean>
  readonly closed: Reactive.Reactive<boolean>
  readonly onToggle: Action
  readonly onKey: Handler<HTMLElementEventMap["keydown"]>
}) => (
  <div class="spar-accordion-section">
    <h3>
      <button
        ref={handle}
        type="button"
        id={`${id}-header`}
        aria-expanded={open}
        aria-controls={`${id}-section`}
        onClick={onToggle}
        onKeydown={onKey}
      >
        {title}
      </button>
    </h3>
    <div role="region" id={`${id}-section`} aria-labelledby={`${id}-header`} hidden={closed}>
      {content}
    </div>
  </div>
)

export const AccordionView = ({ sections }: { readonly sections: ReadonlyArray<Element> }) => (
  <div class="spar-accordion">{sections}</div>
)
