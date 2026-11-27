import { Schema } from "effect"
import { Component, Props, Reactive } from "spar"
import { Item } from "./views.tsx"

export const BadgeView = Component.make(
  {
    active: Props.Reactive(Schema.Boolean),
    tone: Props.Reactive(Schema.NullOr(Schema.String)),
    label: Schema.String,
  },
  function BadgeView({ active, tone, label }) {
    return (
      <button
        class={{ badge: true, "is-active is-loud": active }}
        style={{ color: tone, fontWeight: "bold", "--gap": 4 }}
        aria-pressed={active}
        data-selected={active}
        data-kind="badge"
        data-tone={tone}
        title={label}
      >
        <span class="badge-label">{label}</span>
      </button>
    )
  },
)

export const IconView = Component.make(
  { size: Props.Reactive(Schema.Finite) },
  function IconView({ size }) {
    return (
      <svg viewBox="0 0 10 10" width={size} role="img" aria-label="Dot">
        <circle cx="5" cy="5" r="4" class={{ dot: true }} tabIndex={0} />
        <foreignObject>
          <p>Inside the drawing</p>
        </foreignObject>
      </svg>
    )
  },
)

export const PairView = Component.make({ item: Props.Reactive(Item) }, function PairView({ item }) {
  return (
    <>
      <dt>{Reactive.map(item, (current) => current.id)}</dt>
      <dd>{Reactive.map(item, (current) => current.label)}</dd>
    </>
  )
})

export const GlossaryView = Component.make(
  { rows: Props.Element },
  function GlossaryView({ rows }) {
    return <dl aria-label="Glossary">{rows}</dl>
  },
)

export const RowsView = Component.make({ rows: Props.Element }, function RowsView({ rows }) {
  return <ul aria-label="Rows">{rows}</ul>
})
