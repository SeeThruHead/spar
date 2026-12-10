import { Effect, Match, Schema, SubscriptionRef } from "effect"
import { ClusterSchema, Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { aggregate } from "./aggregate.ts"

export const Todo = Schema.Struct({ id: Schema.String, title: Schema.String, done: Schema.Boolean })

export type Todo = typeof Todo.Type

export const TodoList = Schema.Struct({ todos: Schema.Array(Todo), version: Schema.Int })

export type TodoList = typeof TodoList.Type

export const TodoEvent = Schema.TaggedUnion({
  Added: { id: Schema.String, title: Schema.String },
  Toggled: { id: Schema.String },
})

export type TodoEvent = typeof TodoEvent.Type

export class TitleEmpty extends Schema.TaggedError<TitleEmpty, { readonly brand: unique symbol }>()(
  "TitleEmpty",
  {},
) {}

export class NoSuchTodo extends Schema.TaggedError<NoSuchTodo, { readonly brand: unique symbol }>()(
  "NoSuchTodo",
  { id: Schema.String },
) {}

export const listId = "main"

export const empty: TodoList = { todos: [], version: 0 }

export const evolve = (list: TodoList, event: TodoEvent): TodoList => ({
  version: list.version + 1,
  todos: Match.valueTags(event, {
    Added: ({ id, title }) => [...list.todos, { id, title, done: false }],
    Toggled: ({ id }) =>
      list.todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
  }),
})

export const Todos = Entity.make("Todos", [
  Rpc.make("Add", {
    payload: { request: Schema.String, title: Schema.String },
    success: TodoList,
    error: TitleEmpty,
    primaryKey: ({ request }) => request,
  }).annotate(ClusterSchema.Persisted, true),
  Rpc.make("Toggle", { payload: { id: Schema.String }, success: TodoList, error: NoSuchTodo }),
  Rpc.make("Watch", { success: TodoList, stream: true }),
])

const added = (title: string) => (list: TodoList) =>
  title.trim() === ""
    ? Effect.fail(new TitleEmpty())
    : Effect.succeed([TodoEvent.cases.Added.make({ id: `todo-${list.version + 1}`, title })])

const toggled = (id: string) => (list: TodoList) =>
  list.todos.some((todo) => todo.id === id)
    ? Effect.succeed([TodoEvent.cases.Toggled.make({ id })])
    : Effect.fail(new NoSuchTodo({ id }))

export const TodosLive = Todos.toLayer(
  Effect.gen(function* () {
    const { entityId } = yield* Entity.CurrentAddress
    const todos = yield* aggregate({
      key: `Todos/${entityId}`,
      events: TodoEvent,
      initial: empty,
      evolve,
    })
    return Todos.of({
      Add: ({ payload }) => todos.decide(added(payload.title)),
      Toggle: ({ payload }) => todos.decide(toggled(payload.id)),
      Watch: () => SubscriptionRef.changes(todos.state),
    })
  }),
  { concurrency: "unbounded" },
)
