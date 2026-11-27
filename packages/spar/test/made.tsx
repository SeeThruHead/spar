import { Schema } from "effect"
import { Component, Props, UiState } from "spar"

export const BadgeView = Component.make(
  { text: Schema.String, tone: Schema.optional(Schema.Literals(["calm", "loud"])) },
  function Badge({ text, tone }) {
    return <span data-tone={tone ?? "calm"}>{text}</span>
  },
)

export const CardView = Component.make(
  {
    title: Props.Reactive(Schema.String),
    draft: Props.State(Schema.String),
    count: Schema.Int,
    body: Props.Element,
    field: Props.Handle,
    onSave: Props.Action,
    onPick: Props.Callback(Schema.String),
  },
  function Card({ title, draft, count, body, field, onSave, onPick }) {
    return (
      <article>
        <h2>{title}</h2>
        <BadgeView text={`${count} notes`} />
        <input
          aria-label="Draft"
          ref={field}
          value={draft}
          onInput={(event) => UiState.set(draft, event.currentTarget.value)}
        />
        {body}
        <button onClick={onSave}>Save</button>
        <button onClick={onPick("first")}>Pick first</button>
      </article>
    )
  },
)
