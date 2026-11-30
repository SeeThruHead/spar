import { Schema } from "effect"
import { Component, Props, UiState } from "spar"

const HintView = Component.make({ text: Schema.String }, function HintView({ text }) {
  return <p>{text}</p>
})

export const DeskView = Component.make(
  {
    count: Props.Reactive(Schema.Finite),
    draft: Props.State(Schema.String),
    onAdd: Props.Action,
    onGo: Props.Action,
  },
  function DeskView({ count, draft, onAdd, onGo }) {
    return (
      <main>
        <HintView text="Type a note" />
        <output aria-label="Count">{count}</output>
        <input
          aria-label="Draft"
          value={draft}
          onInput={(event) => UiState.set(draft, event.currentTarget.value)}
        />
        <button onClick={onAdd}>Add</button>
        <button onClick={onGo}>Go</button>
      </main>
    )
  },
)
