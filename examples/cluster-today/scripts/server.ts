import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Effect, Layer, Ref } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import type { HttpServerRequest } from "effect/http"
import { RpcSerialization, RpcServer } from "effect/rpc"
import { TitleEmpty, type Todo, TodosApi } from "../src/api.ts"

const port = Number(Bun.env["PORT"] ?? 8793)

const dist = new URL("../dist/", import.meta.url).pathname

const TodosLive = TodosApi.toLayer(
  Effect.gen(function* () {
    const todos = yield* Ref.make<ReadonlyArray<Todo>>([])
    return TodosApi.of({
      List: () => Ref.get(todos),
      Add: ({ title }) =>
        title.trim() === ""
          ? Effect.fail(new TitleEmpty())
          : Ref.modify(todos, (all) => {
              const todo = { id: `todo-${all.length + 1}`, title, done: false }
              return [todo, [...all, todo]]
            }),
      Toggle: ({ id }) =>
        Ref.update(todos, (all) =>
          all.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
        ),
    })
  }),
)

const page = Effect.fnUntraced(function* (request: HttpServerRequest.HttpServerRequest) {
  const path = new URL(request.url, "http://today.invalid").pathname
  const asset = Bun.file(`${dist}${path.slice(1)}`)
  const found = yield* Effect.promise(() => asset.exists())
  return HttpServerResponse.fromWeb(
    new Response(found && path !== "/" ? asset : Bun.file(`${dist}index.html`)),
  )
})

const app = Layer.mergeAll(
  RpcServer.layerHttp({ group: TodosApi, path: "/rpc", protocol: "http" }).pipe(
    Layer.provide(TodosLive),
    Layer.provide(RpcSerialization.layerNdjson),
  ),
  HttpRouter.add("GET", "/*", page),
)

Layer.launch(
  HttpRouter.serve(app, { disableLogger: true }).pipe(
    Layer.provide(BunHttpServer.layer({ port, hostname: "0.0.0.0" })),
  ),
).pipe(BunRuntime.runMain)
