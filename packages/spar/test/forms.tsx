import { Schema } from "effect"
import { Component, Props, UiState } from "spar"

const LabelView = Component.make({ text: Schema.String }, function LabelView({ text }) {
  return <span>{text}</span>
})

export const DraftView = Component.make(
  {
    draft: Props.State(Schema.String),
    urgent: Props.State(Schema.Boolean),
    saved: Props.Reactive(Schema.String),
    onSave: Props.Action,
  },
  function DraftView({ draft, urgent, saved, onSave }) {
    return (
      <>
        <label>
          <LabelView text="Note" />
          <input value={draft} onInput={(event) => UiState.set(draft, event.currentTarget.value)} />
        </label>
        <label>
          <LabelView text="Urgent" />
          <input type="checkbox" checked={urgent} onChange={UiState.update(urgent, (on) => !on)} />
        </label>
        <button disabled={false} hidden={urgent} onClick={[onSave, UiState.set(draft, "")]}>
          Save note
        </button>
        <output aria-label="Saved">{saved}</output>
      </>
    )
  },
)

export const SpanView = Component.make({ span: Schema.String }, function SpanView({ span }) {
  return <p role="note">{span}</p>
})

export const EmptyView = Component.make({}, function EmptyView() {
  return <p role="status">Nothing here</p>
})

export const CountView = Component.make({ count: Schema.Finite }, function CountView({ count }) {
  return <p role="status">{count} items</p>
})
