import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Layer } from "effect"
import { EntityProxy, EntityProxyServer, LocalSharding, MessageStorage } from "effect/cluster"
import { HttpRouter } from "effect/http"
import { RpcSerialization, RpcServer } from "effect/rpc"
import * as SpanRoutes from "spar/devtools/span-routes"
import * as Spans from "spar/devtools/spans"
import { StockLive } from "../server/StockLive.ts"
import { Stock } from "../src/Stock.ts"

const port = Number(Bun.env["PORT"] ?? 8794)

const Cluster = StockLive.pipe(
  Layer.provideMerge(LocalSharding.layer),
  Layer.provide(MessageStorage.layerNoop),
)

const Rpcs = RpcServer.layerHttp({
  group: EntityProxy.toRpcGroup(Stock),
  path: "/rpc",
  protocol: "websocket",
}).pipe(
  Layer.provide(EntityProxyServer.layerRpcHandlers(Stock)),
  Layer.provide(Cluster),
  Layer.provide(RpcSerialization.layerJson),
)

const app = Layer.mergeAll(Rpcs, SpanRoutes.route, SpanRoutes.recentRoute)

Layer.launch(
  HttpRouter.serve(app, { disableLogger: true }).pipe(
    Layer.provide(BunHttpServer.layer({ port, hostname: "127.0.0.1" })),
    Layer.provide(Spans.layer()),
  ),
).pipe(BunRuntime.runMain)
