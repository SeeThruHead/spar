import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { View } from "spar"
import { SupplierQuery } from "./Catalogue.ts"

const nameIn = (result: AsyncResult.AsyncResult<{ readonly name: string }, unknown>): string =>
  Option.match(AsyncResult.value(result), {
    onNone: () => "waiting",
    onSome: (found) => found.name,
  })

const supplier = Effect.map(SupplierQuery.ask("dairy"), (handle) => ({
  found: handle.result,
}))

const Named = Effect.fn("Named")(
  function* ({ label }: { readonly label: string }) {
    return { label, ...(yield* supplier) }
  },
  Effect.map(View.of((props) => <p aria-label={props.label}>{nameIn(props.found)}</p>)),
)

export const TwoAtOnce = () => (
  <section>
    <Named label="First" />
    <Named label="Second" />
  </section>
)

const Outer = Effect.fn("Outer")(
  () => supplier,
  Effect.map(
    View.of((props) => (
      <article>
        <h2 aria-label="Outer">{nameIn(props.found)}</h2>
        <Named label="Inner" />
      </article>
    )),
  ),
)

export const Nested = () => (
  <section>
    <Outer />
  </section>
)
