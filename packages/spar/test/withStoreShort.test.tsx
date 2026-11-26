import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import { Store, compose, withStore } from "spar"
import * as Testing from "spar/testing"

const State = Schema.Struct({ count: Schema.Finite })

type State = typeof State.Type

class Tally extends Store.Tag<Tally>()("test/withStoreShort/Tally", {
  state: State,
  initialState: { count: 0 },
  actions: {
    added: Store.action(Schema.Struct({ by: Schema.Finite }), (state: State, { by }) => ({
      count: state.count + by,
    })),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
    doubled: Store.selector(Schema.Finite, (state: State) => state.count * 2),
  },
  tasks: {
    cleared: Store.task(Schema.Void, {
      result: Schema.Void,
      run: () => Effect.void,
      finish: (): State => ({ count: 0 }),
      mode: "switch",
    }),
  },
}) {}

const TallyPanel = compose(withStore(Tally))((props) => (
  <section aria-label="Tally">
    <output aria-label="Count">{props.count}</output>
    <output aria-label="Doubled">{props.doubled}</output>
    <button onClick={props.added({ by: 2 })}>Add two</button>
    <button onClick={props.cleared()}>Clear</button>
  </section>
))

const shows = (count: string, doubled: string) =>
  Testing.eventually(() =>
    expect([
      screen.getByLabelText("Count").textContent,
      screen.getByLabelText("Doubled").textContent,
    ]).toEqual([count, doubled]),
  )

describe("withStore with no mapping", () => {
  it.live("gives the view every selector, action and task under its own name", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Tally.with(TallyPanel))
      yield* shows("0", "0")
      yield* Testing.click("button", "Add two")
      yield* shows("2", "4")
      yield* Testing.click("button", "Clear")
      yield* shows("0", "0")
    }),
  )
})
