import { Effect, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component, Reactive } from "spar"
import { SupplierQuery } from "./Catalogue.ts"

const supplier = Effect.map(SupplierQuery.ask("dairy"), (handle) => ({
  name: Reactive.map(handle.result, (result) =>
    Option.match(AsyncResult.value(result), {
      onNone: () => "waiting",
      onSome: (found) => found.name,
    }),
  ),
}))

const Named = Component.make(
  { label: Schema.String },
  function* Named() {
    return yield* supplier
  },
  (props) => <p aria-label={props.label}>{props.name}</p>,
)

export const TwoAtOnce = Component.make({}, function TwoAtOnce() {
  return (
    <section>
      <Named label="First" />
      <Named label="Second" />
    </section>
  )
})

const Outer = Component.make(
  {},
  function* Outer() {
    return yield* supplier
  },
  (props) => (
    <article>
      <h2 aria-label="Outer">{props.name}</h2>
      <Named label="Inner" />
    </article>
  ),
)

export const Nested = Component.make({}, function Nested() {
  return (
    <section>
      <Outer />
    </section>
  )
})
