import { Schema } from "effect"
import { Component, Props, Router } from "spar"

export const SegmentView = Component.make(
  { kind: Schema.String, label: Props.Reactive(Schema.String), inner: Props.Element },
  function SegmentView({ kind, label, inner }) {
    return (
      <section>
        <p>
          {kind} <output data-kind={kind}>{label}</output>
        </p>
        {inner}
      </section>
    )
  },
)

export const ReportView = Component.make(
  { label: Props.Reactive(Schema.String), author: Props.Reactive(Schema.String) },
  function ReportView({ label, author }) {
    return (
      <section>
        <h1>{label}</h1>
        <p>
          Written by <output id="author">{author}</output>
        </p>
      </section>
    )
  },
)

export const HomeView = Component.make({ go: Router.Link }, function HomeView({ go }) {
  return (
    <p>
      <a id="go" href={go.href} onClick={go.onClick}>
        Open the report
      </a>
    </p>
  )
})

export const NothingView = Component.make({ path: Schema.String }, function NothingView({ path }) {
  return <p>Nothing at {path}</p>
})

export const ShellView = Component.make({ page: Props.Element }, function ShellView({ page }) {
  return <main>{page}</main>
})
