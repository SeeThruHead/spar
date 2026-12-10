import { Cause, Effect, Schedule, Schema, Stream, SubscriptionRef } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { Todo, type TodoList, Todos, listId } from "./Todos.ts"

export const Filter = Schema.Literals(["all", "open", "done"])

export type Filter = typeof Filter.Type

export const QueryState = Schema.TaggedUnion({
  Loading: {},
  Loaded: { todos: Schema.Array(Todo), version: Schema.Int },
  Offline: { reason: Schema.String },
})

export type QueryState = typeof QueryState.Type

export const QueryView = Schema.Struct({ state: QueryState, opened: Schema.Int })

export type QueryView = typeof QueryView.Type

export const TodoQuery = Entity.make("TodoQuery", [
  Rpc.make("Watch", { success: QueryView, stream: true }),
])

const filtered = (filter: Filter, list: TodoList): QueryState =>
  QueryState.cases.Loaded.make({
    version: list.version,
    todos: list.todos.filter((todo) =>
      filter === "all" ? true : todo.done === (filter === "done"),
    ),
  })

export const TodoQueryLive = TodoQuery.toLayer(
  Effect.gen(function* () {
    const { entityId } = yield* Entity.CurrentAddress
    const filter = yield* Schema.decodeUnknownEffect(Filter)(entityId).pipe(Effect.orDie)
    const todos = (yield* Todos.client)(listId)
    const view = yield* SubscriptionRef.make<QueryView>({
      state: QueryState.cases.Loading.make({}),
      opened: 0,
    })
    const show = (state: QueryState) => SubscriptionRef.update(view, (now) => ({ ...now, state }))
    const follow = SubscriptionRef.update(view, (now) => ({ ...now, opened: now.opened + 1 })).pipe(
      Effect.andThen(Stream.runForEach(todos.Watch(), (list) => show(filtered(filter, list)))),
      Effect.tapCause((cause) =>
        show(QueryState.cases.Offline.make({ reason: Cause.pretty(cause).split("\n")[0] ?? "" })),
      ),
      Effect.retry(Schedule.spaced("1 second")),
    )
    yield* Effect.forkScoped(follow)
    return TodoQuery.of({ Watch: () => SubscriptionRef.changes(view) })
  }),
  { concurrency: "unbounded" },
)
