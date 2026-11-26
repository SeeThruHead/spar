import { describe, expect, expectTypeOf, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect, Layer, Option, Schema } from "effect"
import { SecureRandom } from "effect/crypto"
import { Component, Props, Query, State, Store, UiState } from "spar"
import type { Reactive, View } from "spar"
import * as Testing from "spar/testing"
import { Inspecting, inspecting, mark } from "../src/internal/inspect.ts"

const Counting = Schema.Struct({ count: Schema.Finite })

type Counting = typeof Counting.Type

class CounterStore extends Store.Tag<CounterStore>()("test/componentMake/Counter", {
  state: Counting,
  initialState: { count: 0 },
  actions: {
    incremented: Store.action(Schema.Void, (state: Counting): Counting => ({
      count: state.count + 1,
    })),
  },
  selectors: { count: Store.selector(Schema.Finite, (state: Counting) => state.count) },
}) {}

const Unreachable = Schema.Struct({ reason: Schema.String })

type Unreachable = typeof Unreachable.Type

class Greeting extends Query.Tag<Greeting>()("test/componentMake/Greeting", {
  input: Schema.String,
  success: Schema.String,
  failure: Unreachable,
  load: (name: string) => Effect.succeed(`Hello, ${name}`),
}) {}

export const Counter = Component.make(
  { name: Schema.String, label: Props.Reactive(Schema.String) },
  function* Counter(props) {
    const store = yield* CounterStore
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const greeting = yield* Greeting.ask(props.name)

    return (
      <section aria-label={props.name}>
        <h2>{props.label}</h2>
        <output aria-label="Count">{store.select.count}</output>
        <output aria-label="Greeting">
          {Query.shown(greeting, {
            loading: "",
            failed: (error) => error.reason,
            loaded: (text) => text,
          })}
        </output>
        <button aria-expanded={open} onClick={store.commands.incremented()}>
          Add one
        </button>
        <button onClick={UiState.update(open, (shown) => !shown)}>Toggle</button>
      </section>
    )
  },
)

export const Page = Component.make({}, function* Page() {
  const label = yield* UiState.make("label", Schema.String, "Counter")

  return <Counter name="Ada" label={label} />
})

const profileOf = (id: string): Effect.Effect<string, Unreachable> =>
  id === "" ? Effect.fail({ reason: "no id" }) : Effect.succeed(`Profile ${id}`)

export const Profile = Component.make({ id: Schema.String }, function* Profile(props) {
  const shown = yield* profileOf(props.id)

  return <p>{shown}</p>
})

const layer = Layer.mergeAll(CounterStore.layer, Greeting.live).pipe(
  Layer.provideMerge(SecureRandom.layerWebCrypto),
  Layer.provideMerge(State.layer),
)

describe("a component made from one Effect", () => {
  it("has its requirements and its errors in its type", () => {
    type CounterProps = { readonly name: string; readonly label: Reactive.Reactive<string> }

    expectTypeOf(Counter).toEqualTypeOf<
      View.Component<CounterProps, never, CounterStore | Greeting, CounterProps>
    >()
    expectTypeOf(Profile).toEqualTypeOf<
      View.Component<{ readonly id: string }, Unreachable, never, { readonly id: string }>
    >()
  })

  it.live("is seen by the inspector with its name, its props and its place in the tree", () =>
    Effect.acquireUseRelease(
      Effect.sync(() => {
        const inspector = new Inspecting()

        inspecting.write(Option.some(inspector))

        return inspector
      }),
      Effect.fnUntraced(function* (inspector) {
        yield* Testing.mount(Page)

        const section = yield* Testing.find("region", "Ada")
        const seen = Option.getOrThrow(inspector.find(Number(section.getAttribute(mark))))

        expect([seen.name, Object.keys(seen.fields), seen.placed]).toEqual([
          "Counter",
          ["name", "label"],
          Option.some({ path: ["Page", "Counter"], services: [] }),
        ])
      }),
      () => Effect.sync(() => inspecting.write(Option.none())),
    ).pipe(Effect.scoped, Effect.provide(layer)),
  )

  it.live("is named after its generator, and Component when the generator has no name", () =>
    Effect.gen(function* () {
      const Anonymous = Component.make({}, function* () {
        yield* Effect.void

        return <p>plain</p>
      })

      expect([Counter.view.displayName, Anonymous.view.displayName]).toEqual([
        "Counter",
        "Component",
      ])
      expect(Anonymous.view({})).toBeDefined()
      yield* Testing.mount(Anonymous)
      yield* Testing.findText("plain")
    }).pipe(Effect.scoped, Effect.provide(layer)),
  )

  it.live("mounts once, reads its store, UI state and query, and updates in place", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Page)
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Greeting").textContent).toBe("Hello, Ada"),
      )
      yield* Testing.click("button", "Add one")
      yield* Testing.eventually(() => expect(screen.getByLabelText("Count").textContent).toBe("1"))
      yield* Testing.click("button", "Toggle")
      yield* Testing.eventually(() =>
        expect(screen.getByRole("button", { name: "Add one" }).getAttribute("aria-expanded")).toBe(
          "true",
        ),
      )
    }).pipe(Effect.scoped, Effect.provide(layer)),
  )
})
