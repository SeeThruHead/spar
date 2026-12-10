import { Layer } from "effect"
import { KeyValueStore } from "effect/persistence"
import { RpcClient, RpcSerialization } from "effect/rpc"
import { Socket } from "effect/socket"
import { BrowserEntity } from "browser-entity"
import { CartLive } from "./Cart.ts"
import { Counter, CounterLive } from "./Counter.ts"
import { TodoQueryLive } from "./TodoQuery.ts"
import { Todos } from "./Todos.ts"

export const serverProtocol = (url: string) =>
  RpcClient.layerProtocolSocket({ retryTransientErrors: true }).pipe(
    Layer.provide(Socket.layerWebSocket(url)),
    Layer.provide(Socket.layerWebSocketConstructorGlobal),
    Layer.provide(RpcSerialization.layerJson),
  )

export const browserEntities = (options: {
  readonly server: string
  readonly counterOnServer: boolean
  readonly storage: Layer.Layer<KeyValueStore.KeyValueStore>
}) =>
  Layer.mergeAll(
    options.counterOnServer ? BrowserEntity.remote(Counter) : CounterLive,
    CartLive,
    TodoQueryLive,
    BrowserEntity.remote(Todos),
  ).pipe(
    Layer.provide(serverProtocol(options.server)),
    Layer.provide(options.storage),
    Layer.provideMerge(BrowserEntity.layer),
  )
