import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer, Option, Stream } from "effect"
import { type Sharding, TestRunner } from "effect/cluster"
import { KeyValueStore } from "effect/persistence"
import { BrowserEntity } from "browser-entity"
import { Cart, CartLive, itemCount } from "../src/entities/Cart.ts"
import { TodoQuery, TodoQueryLive } from "../src/entities/TodoQuery.ts"
import { TodoRequest, Todos, TodosLive } from "../src/entities/Todos.ts"

const runtimes: ReadonlyArray<
  readonly [string, Layer.Layer<Sharding.Sharding, never, KeyValueStore.KeyValueStore>]
> = [
  ["browser-entity", Layer.orDie(BrowserEntity.layerStored({ outboxKey: "test/outbox" }))],
  ["Effect Cluster's TestRunner", TestRunner.layer],
]

const shopping = Effect.gen(function* () {
  const cart = (yield* Cart.client)("me")
  yield* cart.AddItem({ sku: "tea" })
  yield* cart.AddItem({ sku: "tea" })
  yield* cart.AddItem({ sku: "jam" })
  yield* cart.AddItem({ sku: "cake" })
  yield* cart.AddItem({ sku: "cake" })
  const refused = yield* Effect.flip(cart.AddItem({ sku: "jam" }))
  const after = yield* cart.RemoveItem({ sku: "tea" })
  return { refused: refused._tag, items: itemCount(after) }
})

const replayed = Effect.gen(function* () {
  const store = yield* KeyValueStore.KeyValueStore
  return yield* store.get("Cart/me")
})

const todoList = Effect.gen(function* () {
  const todos = (yield* Todos.client)("main")
  yield* todos.Add({ request: TodoRequest.make("r1"), title: "Buy milk" })
  const empty = yield* Effect.flip(todos.Add({ request: TodoRequest.make("r2"), title: " " }))
  const list = yield* todos.Toggle({ id: "todo-1" })
  return { empty: empty._tag, list }
})

const sharedQuery = Effect.gen(function* () {
  const query = yield* TodoQuery.client
  const todos = (yield* Todos.client)("main")
  yield* todos.Add({ request: TodoRequest.make("r1"), title: "Buy milk" })
  process.stderr.write("TRACE added\n")
  const first = yield* query("all")
    .Watch()
    .pipe(
      Stream.filter((view) => view.state._tag === "Loaded"),
      Stream.take(1),
      Stream.runHead,
    )
  process.stderr.write("TRACE first\n")
  const second = yield* query("all").Watch().pipe(Stream.take(1), Stream.runHead)
  process.stderr.write("TRACE second\n")
  return { first, second }
})

describe.each(runtimes)("on %s", (_name, runtime) => {
  it.live("the cart refuses a sixth item and keeps its events", () =>
    Effect.gen(function* () {
      const result = yield* shopping
      const events = yield* replayed
      expect(result).toEqual({ refused: "CartFull", items: 4 })
      expect(events).toContain("ItemRemoved")
    }).pipe(
      Effect.provide(
        CartLive.pipe(Layer.provideMerge(runtime), Layer.provideMerge(KeyValueStore.layerMemory)),
      ),
    ),
  )

  it.live("the todo list refuses an empty title and toggles", () =>
    Effect.map(
      Effect.provide(
        todoList,
        TodosLive.pipe(Layer.provideMerge(runtime), Layer.provide(KeyValueStore.layerMemory)),
      ),
      ({ empty, list }) => {
        expect(empty).toBe("TitleEmpty")
        expect(list.todos).toEqual([{ id: "todo-1", title: "Buy milk", done: true }])
      },
    ),
  )

  it.live("two views of one query share one upstream stream", () =>
    Effect.map(
      Effect.provide(
        sharedQuery,
        Layer.mergeAll(TodoQueryLive, TodosLive).pipe(
          Layer.provideMerge(runtime),
          Layer.provide(KeyValueStore.layerMemory),
        ),
      ),
      ({ first, second }) => {
        expect(first.pipe((view) => Option.getOrUndefined(view)?.opened)).toBe(1)
        expect(second.pipe((view) => Option.getOrUndefined(view)?.opened)).toBe(1)
      },
    ),
  )
})
