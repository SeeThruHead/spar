import { Schema } from "effect"
import { Component, Props } from "spar"

export const SegmentView = Component.make(
  {
    kind: Schema.String,
    label: Props.Reactive(Schema.String),
    status: Props.Reactive(Schema.String),
    inner: Props.Element,
  },
  function SegmentView(props) {
    return (
      <section class="segment" aria-label={props.kind}>
        <p>
          <strong>{props.kind}</strong>{" "}
          <output aria-label={`${props.kind} name`}>{props.label}</output>{" "}
          <output aria-label={`${props.kind} status`}>{props.status}</output>
        </p>
        {props.inner}
      </section>
    )
  },
)

export const DeepMissingView = Component.make(
  { path: Schema.String },
  function DeepMissingView({ path }) {
    return <p>Nothing more at {path}.</p>
  },
)
