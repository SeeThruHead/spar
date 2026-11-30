import { Schema } from "effect"
import { Component, Props } from "spar"

export const SectionView = Component.make(
  {
    id: Schema.String,
    title: Schema.String,
    content: Props.Element,
    handle: Props.Handle,
    open: Props.Reactive(Schema.Boolean),
    closed: Props.Reactive(Schema.Boolean),
    onToggle: Props.Action,
    onKey: Props.Handler("keydown"),
  },
  function SectionView({ id, title, content, handle, open, closed, onToggle, onKey }) {
    return (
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
  },
)

export const AccordionView = Component.make(
  { sections: Schema.Array(Props.Element) },
  function AccordionView({ sections }) {
    return <div class="spar-accordion">{sections}</div>
  },
)
