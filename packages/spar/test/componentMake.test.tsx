import { describe, expect, expectTypeOf, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect, Layer, Option, Schema, pipe } from "effect"
import type { Scope } from "effect"
import { SecureRandom } from "effect/crypto"
import { Component, Props, Query, State, Store, UiState, View } from "spar"
import type { Element, Reactive } from "spar"
import * as Testing from "spar/testing"
import { Inspecting, inspecting, mark } from "../src/render/internal/inspect.ts"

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

const counting = Effect.map(Effect.service(CounterStore), (store) => ({
  count: store.select.count,
  onAdd: store.commands.incremented(),
}))

const toggling = Effect.map(UiState.make("open", Schema.Boolean, false), (open) => ({
  open,
  onToggle: UiState.update(open, (shown) => !shown),
}))

const greeted = (name: string) =>
  Effect.map(Greeting.ask(name), (greeting) => ({
    greeting: Query.shown(greeting, {
      loading: "",
      failed: (error) => error.reason,
      loaded: (text) => text,
    }),
  }))

export const Counter = Component.make(
  { name: Schema.String, label: Props.Reactive(Schema.String) },
  function* Counter(props) {
    return { ...(yield* counting), ...(yield* toggling), ...(yield* greeted(props.name)) }
  },
  (props) => (
    <section aria-label={props.name}>
      <h2>{props.label}</h2>
      <output aria-label="Count">{props.count}</output>
      <output aria-label="Greeting">{props.greeting}</output>
      <button aria-expanded={props.open} onClick={props.onAdd}>
        Add one
      </button>
      <button onClick={props.onToggle}>Toggle</button>
    </section>
  ),
)

export const Page = Component.make(
  {},
  function* Page() {
    return { label: yield* UiState.make("label", Schema.String, "Counter") }
  },
  (props) => <Counter name="Ada" label={props.label} />,
)

export const AllInOne = Component.make({}, function* AllInOne() {
  const store = yield* CounterStore

  return <output aria-label="Count">{store.select.count}</output>
})

const profileOf = (id: string): Effect.Effect<string, Unreachable> =>
  id === "" ? Effect.fail({ reason: "no id" }) : Effect.succeed(`Profile ${id}`)

export const Profile = Component.make({ id: Schema.String }, function* Profile(props) {
  const shown = yield* profileOf(props.id)

  return <p>{shown}</p>
})

const Skeleton = Component.make({ id: Schema.String }, function Skeleton({ id }) {
  return <p role="status">Loading {id}</p>
})

const Slow = Component.make(
  { id: Schema.String },
  function* Slow({ id }) {
    yield* Effect.sleep("20 millis")

    return { text: `Loaded ${id}` }
  },
  (props) => <p>{props.text}</p>,
)

const Waiting = pipe(Slow, View.pending(Skeleton))

const Shelf = Component.make({}, function Shelf() {
  return (
    <section aria-label="Shelf">
      <Waiting id="a" />
    </section>
  )
})

const layer = Layer.mergeAll(CounterStore.layer, Greeting.live).pipe(
  Layer.provideMerge(SecureRandom.layerWebCrypto),
  Layer.provideMerge(State.layer),
)

describe("a component made from one Effect", () => {
  it("has its requirements and its errors in its type", () => {
    type CounterProps = { readonly name: string; readonly label: Reactive.Reactive<string> }

    expectTypeOf(Counter.mount).toEqualTypeOf<
      (props: CounterProps) => Effect.Effect<Element, never, CounterStore | Greeting | Scope.Scope>
    >()
    expectTypeOf(Counter.view).parameter(0).toHaveProperty("onToggle")
    expectTypeOf(AllInOne).toEqualTypeOf<View.Component<{}, never, CounterStore, {}>>()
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

        expect([seen.name, Object.keys(seen.fields ?? {}), seen.placed]).toEqual([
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

  it.live("still allows the view inside the generator", () =>
    Effect.gen(function* () {
      yield* Testing.mount(AllInOne)
      yield* Testing.eventually(() => expect(screen.getByLabelText("Count").textContent).toBe("0"))
    }).pipe(Effect.scoped, Effect.provide(layer)),
  )

  it("leaves a view with nothing to build as it is when told which services it uses", () => {
    expect(Component.uses(["Clock"], Skeleton)).toBe(Skeleton)
  })

  it("keeps its view a plain function of its props, callable without the effect", () => {
    expect(Slow.view({ id: "x", text: "Loaded x" })).toMatchObject({
      tag: "p",
      props: { children: "Loaded x" },
    })
  })

  it.live("can be only a view, with a slow child that shows a placeholder first", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Shelf)
      yield* Testing.findText("Loading a")
      yield* Testing.findText("Loaded a")
      expect(screen.getByRole("region", { name: "Shelf" })).toBeDefined()
    }).pipe(Effect.scoped),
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
