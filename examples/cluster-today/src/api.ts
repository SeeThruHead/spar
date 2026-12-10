import { Context, Effect, Layer, Schema } from "effect"
import { Rpc, RpcGroup } from "effect/rpc"
import { Backend } from "spar"

export const Todo = Schema.Struct({ id: Schema.String, title: Schema.String, done: Schema.Boolean })

export type Todo = typeof Todo.Type

export class TitleEmpty extends Schema.TaggedError<TitleEmpty, { readonly brand: unique symbol }>()(
  "TitleEmpty",
  {},
) {}

export class TodosApi extends RpcGroup.make(
  Rpc.make("List", { success: Schema.Array(Todo) }),
  Rpc.make("Add", { payload: { title: Schema.String }, success: Todo, error: TitleEmpty }),
  Rpc.make("Toggle", { payload: { id: Schema.String } }),
) {}

export class TodosClient extends Context.Service<
  TodosClient,
  Effect.Success<ReturnType<typeof Backend.rpc<RpcGroup.Rpcs<typeof TodosApi>>>>
>()("today/TodosClient") {
  static readonly layer = Layer.effect(TodosClient, Backend.rpc(TodosApi, "/rpc"))
}
