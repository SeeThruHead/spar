import { existsSync } from "node:fs"
import { BunHttpServer, BunRuntime, BunServices } from "@effect/platform-bun"
import { Effect, Layer } from "effect"
import {
  EntityProxy,
  EntityProxyServer,
  KeyValueMessageStorage,
  LocalSharding,
} from "effect/cluster"
import { HttpRouter, HttpServerResponse } from "effect/http"
import type { HttpServerRequest } from "effect/http"
import { KeyValueStore } from "effect/persistence"
import { RpcSerialization, RpcServer } from "effect/rpc"
import { Counter, CounterLive } from "../src/entities/Counter.ts"
import { Todos, TodosLive } from "../src/entities/Todos.ts"

const port = Number(Bun.env["PORT"] ?? 8791)

const dist = Bun.env["DIST"] ?? new URL("../dist/", import.meta.url).pathname

const data = Bun.env["DATA"] ?? new URL("../.data/", import.meta.url).pathname

const Group = EntityProxy.toRpcGroup(Todos).merge(EntityProxy.toRpcGroup(Counter))

const Cluster = Layer.mergeAll(TodosLive, CounterLive).pipe(
  Layer.provideMerge(LocalSharding.layer),
  Layer.provide(KeyValueMessageStorage.layer({ key: "server-messages" })),
  Layer.provide(KeyValueStore.layerFileSystem(data)),
  Layer.provide(BunServices.layer),
)

const Rpcs = RpcServer.layerHttp({ group: Group, path: "/rpc", protocol: "websocket" }).pipe(
  Layer.provide(
    Layer.mergeAll(
      EntityProxyServer.layerRpcHandlers(Todos),
      EntityProxyServer.layerRpcHandlers(Counter),
    ),
  ),
  Layer.provide(Cluster),
  Layer.provide(RpcSerialization.layerJson),
)

const pathOf = (request: HttpServerRequest.HttpServerRequest): string =>
  new URL(request.url, "http://cluster.invalid").pathname

const page = Effect.fnUntraced(function* (request: HttpServerRequest.HttpServerRequest) {
  const path = pathOf(request)
  const asset = Bun.file(`${dist}${path.slice(1)}`)
  const found = yield* Effect.sync(() => existsSync(`${dist}${path.slice(1)}`))
  const file = found && path !== "/" ? asset : Bun.file(`${dist}index.html`)
  return HttpServerResponse.fromWeb(new Response(file))
})

const app = Layer.mergeAll(Rpcs, HttpRouter.add("GET", "/*", page))

Layer.launch(
  HttpRouter.serve(app, { disableLogger: true }).pipe(
    Layer.provide(BunHttpServer.layer({ port, hostname: "0.0.0.0" })),
  ),
).pipe(BunRuntime.runMain)
