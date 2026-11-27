import { Schema } from "effect"
import { Component, Props } from "spar"

export const DraftView = Component.make(
  {
    text: Props.State(Schema.String),
    onType: Props.Handler("input"),
    onLoad: Props.Action,
    onClear: Props.Action,
  },
  function DraftView({ text, onType, onLoad, onClear }) {
    return (
      <p>
        <input aria-label="Draft" value={text} onInput={onType} />
        <button type="button" onClick={onLoad}>
          Load
        </button>
        <button type="button" onClick={onClear}>
          Clear
        </button>
      </p>
    )
  },
)
