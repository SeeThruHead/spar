import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Reactive } from "spar"
import { SupplierQuery } from "./Catalogue.ts"

const supplier = Effect.map(SupplierQuery.ask("dairy"), (handle) => ({
  name: Reactive.map(handle.result, (result) =>
    Option.match(AsyncResult.value(result), {
      onNone: () => "waiting",
      onSome: (found) => found.name,
    }),
  ),
}))

const Named = Effect.fn("Named")(
  function* ({ label }: { readonly label: string }) {
    return { label, ...(yield* supplier) }
  },
  Effect.map((props) => <p aria-label={props.label}>{props.name}</p>),
)

export const TwoAtOnce = () => (
  <section>
    <Named label="First" />
    <Named label="Second" />
  </section>
)

const Outer = Effect.fn("Outer")(
  () => supplier,
  Effect.map((props) => (
    <article>
      <h2 aria-label="Outer">{props.name}</h2>
      <Named label="Inner" />
    </article>
  )),
)

export const Nested = () => (
  <section>
    <Outer />
  </section>
)
