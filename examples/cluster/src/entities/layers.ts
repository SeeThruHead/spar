import { Layer } from "effect"
import { KeyValueStore } from "effect/persistence"
import { RpcClient, RpcSerialization } from "effect/rpc"
import { Socket } from "effect/socket"
import { BrowserEntity } from "browser-entity"
import { CounterEntityLive, CountersOnCluster } from "../alchemy/CounterEntity.ts"
import { CountersInTab } from "../alchemy/Counters.ts"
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
  readonly alchemyAsEntity: boolean
  readonly storage: Layer.Layer<KeyValueStore.KeyValueStore>
}) =>
  Layer.mergeAll(
    options.counterOnServer ? Layer.empty : CounterLive,
    options.alchemyAsEntity
      ? CountersOnCluster.pipe(Layer.provideMerge(CounterEntityLive))
      : CountersInTab,
    CartLive,
    TodoQueryLive,
  ).pipe(
    Layer.provideMerge(
      BrowserEntity.layerConnected({
        remote: options.counterOnServer ? [Todos, Counter] : [Todos],
        outboxKey: "spar-cluster/outbox",
      }),
    ),
    Layer.provide(serverProtocol(options.server)),
    Layer.provide(options.storage),
  )
