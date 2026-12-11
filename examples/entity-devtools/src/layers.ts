import { BrowserKeyValueStore, IndexedDb } from "@effect/platform-browser"
import { Layer } from "effect"
import { RpcClient, RpcSerialization } from "effect/rpc"
import { Backend } from "spar"
import { BrowserEntity } from "browser-entity"
import { Basket } from "./Basket.ts"
import { ShopperLive } from "./Shopper.ts"
import { Stock } from "./Stock.ts"

const storage = BrowserKeyValueStore.layerIndexedDb({ database: "entity-devtools" }).pipe(
  Layer.provide(IndexedDb.layerWindow),
  Layer.orDie,
)

const server = (url: string) =>
  RpcClient.layerProtocolSocket({ retryTransientErrors: true, pingInterval: "30 seconds" }).pipe(
    Layer.provide(Backend.layerSocket(url)),
    Layer.provide(RpcSerialization.layerJson),
  )

const entities = BrowserEntity.layerConnected({
  remote: [Stock],
  outboxKey: "entity-devtools/outbox",
})

export const shop = (url: string) =>
  ShopperLive.pipe(
    Layer.provideMerge(entities),
    Layer.provideMerge(Basket.layerSaved),
    Layer.provide(server(url)),
    Layer.provide(storage),
  )
