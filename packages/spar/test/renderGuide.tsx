import {
  Context,
  Effect,
  Layer,
  Match,
  Queue,
  Schedule,
  Schema,
  Stream,
  SubscriptionRef,
  pipe,
} from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Reactive, View, mount } from "spar/render"

const counting = Effect.gen(function* () {
  const count = yield* SubscriptionRef.make(0)

  return {
    count: Reactive.fromRef(count),
    onAdd: SubscriptionRef.update(count, (n) => n + 1),
  }
})

export const RefCounter = () =>
  Effect.map(counting, (props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
    </section>
  ))

const LabelledView = (props: {
  readonly label: string
  readonly count: Reactive.Reactive<number>
  readonly onAdd: Effect.Effect<void>
}) => (
  <section aria-label={props.label}>
    <output>{props.count}</output>
    <button onClick={props.onAdd}>Add to {props.label}</button>
  </section>
)

export const Labelled = Effect.fn("Labelled")(function* (props: {
  readonly label: string
  readonly start: number
}) {
  const count = yield* SubscriptionRef.make(props.start)

  return {
    label: props.label,
    count: Reactive.fromRef(count),
    onAdd: SubscriptionRef.update(count, (n) => n + 1),
  }
}, Effect.map(LabelledView))

export const Fruit = () =>
  Effect.sync(() => (
    <main>
      <Labelled label="apples" start={1} />
      <Labelled label="pears" start={5} />
    </main>
  ))

const Message = Schema.TaggedUnion({ Added: {}, Reset: {} })

type Message = typeof Message.Type

const update = (count: number, message: Message): number =>
  Match.valueTags(message, { Added: () => count + 1, Reset: () => 0 })

const reducing = Effect.gen(function* () {
  const messages = yield* Queue.unbounded<Message>()
  const count = yield* Reactive.fromStream(
    0,
    Stream.fromQueue(messages).pipe(Stream.scan(() => 0, update)),
  )

  return {
    count,
    onAdd: Effect.asVoid(Queue.offer(messages, Message.cases.Added.make({}))),
    onReset: Effect.asVoid(Queue.offer(messages, Message.cases.Reset.make({}))),
  }
})

export const ReducerCounter = () =>
  Effect.map(reducing, (props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
      <button onClick={props.onReset}>Reset</button>
    </section>
  ))

const countAtom = Atom.make(0)

const following = Effect.gen(function* () {
  const registry = yield* AtomRegistry.AtomRegistry

  return {
    count: yield* Reactive.fromAtom(countAtom),
    onAdd: Effect.sync(() => registry.update(countAtom, (n) => n + 1)),
  }
})

export const AtomCounter = () =>
  Effect.map(following, (props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
    </section>
  ))

export class Counts extends Context.Service<
  Counts,
  { readonly count: SubscriptionRef.SubscriptionRef<number>; readonly add: Effect.Effect<void> }
>()("guide/Counts") {
  static readonly layer = Layer.effect(
    Counts,
    Effect.gen(function* () {
      const count = yield* SubscriptionRef.make(0)

      return Counts.of({ count, add: SubscriptionRef.update(count, (n) => n + 1) })
    }),
  )
}

const Total = () =>
  Effect.map(Counts, (counts) => <output>{Reactive.fromRef(counts.count)}</output>)

const Add = () => Effect.map(Counts, (counts) => <button onClick={counts.add}>Add 1</button>)

export const Page = () =>
  Effect.sync(() => (
    <main>
      <Total />
      <article>
        <Add />
      </article>
    </main>
  ))

const OwnPage = View.provide(Counts.layer)(Page)

export const TwoPages = () =>
  Effect.sync(() => (
    <div>
      <OwnPage />
      <OwnPage />
    </div>
  ))

export class Offline extends Schema.TaggedError<Offline, { readonly brand: unique symbol }>()(
  "Offline",
  {},
) {}

export class Weather extends Context.Service<
  Weather,
  { readonly now: Effect.Effect<number, Offline> }
>()("guide/Weather") {}

const reading = Effect.flatMap(Weather, (weather) =>
  Effect.map(weather.now, (degrees) => `${degrees} degrees`),
)

export const Fetched = () => Effect.map(reading, (text) => <output>{text}</output>)

export const FetchedOrOffline = () =>
  Effect.catchTag(Fetched(), "Offline", () => Effect.sync(() => <p>You are offline</p>))

const polling = Reactive.fromStream(
  "",
  Stream.fromEffectSchedule(
    Effect.catchTag(reading, "Offline", () => Effect.succeed("offline")),
    Schedule.spaced("10 seconds"),
  ),
)

export const Polled = () => Effect.map(polling, (text) => <output>{text}</output>)

export const Search = Effect.fn("Search")(
  function* (props: { readonly find: (text: string) => Effect.Effect<string> }) {
    const typed = yield* SubscriptionRef.make("")
    const found = yield* Reactive.fromStream(
      "",
      SubscriptionRef.changes(typed).pipe(
        Stream.debounce("50 millis"),
        Stream.switchMap((text) => Stream.fromEffect(props.find(text))),
      ),
    )

    return { found, onType: (text: string) => SubscriptionRef.set(typed, text) }
  },
  Effect.map((props) => (
    <label>
      Place
      <input onInput={(event) => props.onType(event.currentTarget.value)} />
      <output>{props.found}</output>
    </label>
  )),
)

const Row = (props: { readonly name: string }) => Effect.sync(() => <li>{props.name}</li>)

export const Names = Effect.fn("Names")(
  function* (props: { readonly names: Reactive.Reactive<ReadonlyArray<string>> }) {
    return yield* pipe(
      props.names,
      Reactive.mapBy(
        (name: string) => name,
        Row,
        (_, name) => ({ name }),
      ),
    )
  },
  Effect.map((rows) => <ul>{rows}</ul>),
)

export const program = (target: HTMLElement) => mount(Page, { target, layer: Counts.layer })
