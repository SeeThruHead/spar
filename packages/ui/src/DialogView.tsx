import { Events, Handle } from "spar"
import type { Action, Element } from "spar"

export const DialogView = ({
  id,
  title,
  content,
  close,
  onClose,
}: {
  readonly id: string
  readonly title: string
  readonly content: Element
  readonly close: Handle.Handle
  readonly onClose: Action
}) => (
  <div class="spar-backdrop" onClick={onClose}>
    <div
      class="spar-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onClick={Events.stop([])}
    >
      <h2 id={`${id}-title`}>{title}</h2>
      {content}
      <button ref={close} type="button" class="spar-button spar-quiet" onClick={onClose}>
        Close
      </button>
    </div>
  </div>
)
