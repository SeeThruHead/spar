import { Context, Duration, Effect, FiberHandle, Ref, Schema, pipe } from "effect"
import { Component, Events, Props, Query, Reactive, Store, UiState } from "spar"
import type { Action } from "spar"
import { valueOf } from "./results.ts"

const Counting = Schema.Struct({
  count: Schema.Int,
  phase: Schema.Literals(["idle", "resetting"]),
})

type Counting = typeof Counting.Type

const fresh: Counting = { count: 0, phase: "idle" }

export class CounterStore extends Store.Tag<CounterStore>()("components/Counter", {
  state: Counting,
  initialState: fresh,
  actions: {
    incremented: Store.action(Schema.Void, (state: Counting): Counting => ({
      ...state,
      count: state.count + 1,
    })),
    resetClicked: Store.action(Schema.Void, (state: Counting): Counting => ({
      ...state,
      phase: "resetting",
    })),
    resetCompleted: Store.action(Schema.Void, (_state: Counting): Counting => fresh),
  },
  selectors: {
    count: Store.selector(Schema.Int, (state: Counting) => state.count),
    phase: Store.selector(Schema.String, (state: Counting) => state.phase),
  },
}) {}

const resetting = Effect.fnUntraced(function* () {
  const store = yield* CounterStore
  const running = yield* FiberHandle.make()
  const reset = Effect.gen(function* () {
    yield* store.commands.resetClicked()
    yield* Effect.sleep(Duration.millis(50))
    yield* store.commands.resetCompleted()
  })

  return { onReset: Effect.asVoid(FiberHandle.run(running, reset, { onlyIfMissing: true })) }
})

const onKey = (key: string, action: Action) =>
  Events.onWindow("keydown", (event) => (event.key === key ? action : []))

export const ResetCounter = Component.make(
  {},
  function* ResetCounter() {
    const store = yield* CounterStore
    const onIncrement = store.commands.incremented()

    yield* onKey("+", onIncrement)

    return {
      count: store.select.count,
      phase: store.select.phase,
      onIncrement,
      ...(yield* resetting()),
    }
  },
  (props) => (
    <section aria-label="Counter">
      <output aria-label="Count">{props.count}</output>
      <output aria-label="Phase">{props.phase}</output>
      <button onClick={props.onIncrement}>Add 1</button>
      <button onClick={props.onReset}>Reset after a delay</button>
    </section>
  ),
)

const MenuItem = Component.make(
  { item: Props.Reactive(Schema.String), onPick: Props.Action },
  function MenuItem({ item, onPick }) {
    return (
      <li role="menuitem" onClick={onPick}>
        {item}
      </li>
    )
  },
)

const Menu = Component.make(
  { label: Schema.String, items: Props.Element },
  function Menu({ label, items }) {
    return (
      <ul role="menu" aria-label={label}>
        {items}
      </ul>
    )
  },
)

export const Dropdown = Component.make(
  {
    label: Schema.String,
    items: Schema.Array(Schema.String),
    onPick: Props.Callback(Schema.String),
  },
  function* Dropdown({ label, items, onPick }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    yield* onKey("Escape", UiState.set(open, false))

    const rows = yield* pipe(
      Reactive.succeed(items),
      Reactive.mapBy(
        (item: string) => item,
        MenuItem,
        (item, key) => ({ item, onPick: [onPick(key), UiState.set(open, false)] }),
      ),
    )

    return { open, menu: yield* pipe(open, Reactive.when(Menu, { label, items: rows })) }
  },
  (props) => (
    <div class="dropdown">
      <button aria-expanded={props.open} onClick={UiState.update(props.open, (open) => !open)}>
        {props.label}
      </button>
      {props.menu}
    </div>
  ),
)

export const Toolbar = Component.make(
  {},
  function* Toolbar() {
    return {
      sort: yield* UiState.make("sort", Schema.String, "Newest"),
      show: yield* UiState.make("show", Schema.String, "Everything"),
    }
  },
  (props) => (
    <header>
      <Dropdown
        label="Sort by"
        items={["Newest", "Oldest", "Largest"]}
        onPick={(item) => UiState.set(props.sort, item)}
      />
      <Dropdown
        label="Show"
        items={["Everything", "Mine"]}
        onPick={(item) => UiState.set(props.show, item)}
      />
      <output aria-label="Sort">{props.sort}</output>
      <output aria-label="Shown">{props.show}</output>
    </header>
  ),
)

export class Shop extends Context.Service<
  Shop,
  { readonly ordersOf: (userId: string) => Effect.Effect<ReadonlyArray<string>> }
>()("components/Shop") {}

export class OrdersQuery extends Query.Tag<OrdersQuery>()("components/Orders", {
  input: Schema.String,
  success: Schema.Array(Schema.String),
  failure: Schema.Never,
  load: (userId: string) => Effect.flatMap(Effect.service(Shop), (shop) => shop.ordersOf(userId)),
}) {}

type Session = { readonly userId: string }

export class SessionStore extends Store.Tag<SessionStore>()("components/Session", {
  state: Schema.Struct({ userId: Schema.String }),
  initialState: { userId: "ada" },
  actions: {
    signedIn: Store.action(Schema.String, (_state: Session, userId: string): Session => ({
      userId,
    })),
  },
  selectors: { userId: Store.selector(Schema.String, (state: Session) => state.userId) },
}) {}

export const Orders = Component.make(
  { userId: Props.Reactive(Schema.String) },
  function* Orders({ userId }) {
    return { orders: yield* OrdersQuery.ask(userId) }
  },
  (props) => (
    <p aria-label="Orders">
      {Reactive.map(valueOf(props.orders), (found) => `${found?.length ?? 0} orders`)}
    </p>
  ),
)

export const Account = Component.make(
  {},
  function* Account() {
    const session = yield* SessionStore

    return { userId: session.select.userId, onSwitch: session.commands.signedIn("grace") }
  },
  (props) => (
    <section>
      <h2 aria-label="User">{props.userId}</h2>
      <button onClick={props.onSwitch}>Switch user</button>
      <Orders userId={props.userId} />
    </section>
  ),
)

export const hovering = Effect.map(UiState.make("hovered", Schema.Boolean, false), (hovered) => ({
  hovered,
  onEnter: UiState.set(hovered, true),
  onLeave: UiState.set(hovered, false),
}))

export const Card = Component.make(
  { title: Schema.String },
  function* Card() {
    return yield* hovering
  },
  (props) => (
    <article
      aria-label={props.title}
      class={{ card: true, raised: props.hovered }}
      onPointerenter={props.onEnter}
      onPointerleave={props.onLeave}
    >
      {props.title}
    </article>
  ),
)

export const Avatar = Component.make(
  { name: Schema.String },
  function* Avatar({ name }) {
    return { initials: name.slice(0, 1).toUpperCase(), ...(yield* hovering) }
  },
  (props) => (
    <figure aria-label={props.name} onPointerenter={props.onEnter} onPointerleave={props.onLeave}>
      <span>{props.initials}</span>
      <figcaption hidden={Reactive.map(props.hovered, (hovered) => !hovered)}>
        {props.name}
      </figcaption>
    </figure>
  ),
)

const ticking = Effect.fn("ticking")(function* (ticks: UiState.UiState<number>) {
  yield* Effect.sleep("10 millis")
  yield* UiState.set(ticks, 1)
})

export const Ticker = Component.make(
  {},
  function* Ticker() {
    const ticks = yield* UiState.make("ticks", Schema.Int, 0)

    yield* Effect.forkScoped(ticking(ticks))

    return { ticks }
  },
  (props) => <output aria-label="Ticks">{props.ticks}</output>,
)

const Tag = Component.make({ tag: Props.Reactive(Schema.String) }, function Tag({ tag }) {
  return <li>{tag}</li>
})

export const Tags = Component.make(
  {},
  function* Tags() {
    const tags = yield* UiState.make("tags", Schema.Array(Schema.String), ["one", "two"])

    return {
      tags: yield* pipe(
        tags,
        Reactive.mapBy(
          (tag: string) => tag,
          Tag,
          (tag) => ({ tag }),
        ),
      ),
    }
  },
  (props) => <ul aria-label="Tags">{props.tags}</ul>,
)

export const Picker = Component.make(
  {},
  function* Picker() {
    const order = yield* UiState.make("order", Schema.Array(Schema.String), ["fruit", "tea"])

    return {
      onFlip: UiState.update(order, (names) => names.toReversed()),
      pickers: yield* pipe(
        order,
        Reactive.mapBy(
          (name: string) => name,
          Dropdown,
          (_name, key) => ({ label: key, items: ["a", "b"], onPick: () => Effect.void }),
        ),
      ),
    }
  },
  (props) => (
    <section>
      <button onClick={props.onFlip}>Flip</button>
      {props.pickers}
    </section>
  ),
)

export const Gallery = Component.make({}, function Gallery() {
  return (
    <main>
      <Card title="Release notes" />
      <Avatar name="ada" />
      <Tags />
    </main>
  )
})

export class Calls extends Context.Service<Calls, Ref.Ref<number>>()("components/Calls") {}

export const Counted = Component.make(
  {},
  function* Counted() {
    const calls = yield* Calls
    const store = yield* CounterStore

    yield* Ref.update(calls, (n) => n + 1)

    return {
      count: store.select.count,
      onIncrement: store.commands.incremented(),
      ...(yield* hovering),
    }
  },
  (props) => (
    <p>
      <output aria-label="Counted">{props.count}</output>
      <button onClick={props.onIncrement}>More</button>
    </p>
  ),
)

export const [Unnamed] = [
  Component.make(
    {},
    function* () {
      return { text: yield* Effect.succeed("unnamed") }
    },
    (props) => <p>{props.text}</p>,
  ),
]
