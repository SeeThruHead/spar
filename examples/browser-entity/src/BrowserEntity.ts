import { Layer } from "effect"
import {
  KeyValueMessageStorage,
  LocalSharding,
  MessageStorage,
  ShardingConfig,
} from "effect/cluster"

type RemoteEntities = Parameters<typeof LocalSharding.layerRemote>[0]

export const layer = LocalSharding.layer.pipe(Layer.provide(MessageStorage.layerNoop))

export const layerStored = (options: { readonly outboxKey: string }) =>
  LocalSharding.layer.pipe(Layer.provide(KeyValueMessageStorage.layer({ key: options.outboxKey })))

export const layerRemote = (options: { readonly remote: RemoteEntities }) =>
  LocalSharding.layer.pipe(
    Layer.provide(LocalSharding.layerRemote(options.remote)),
    Layer.provide(MessageStorage.layerNoop),
  )

export const layerConnected = (options: {
  readonly remote: RemoteEntities
  readonly outboxKey: string
}) =>
  LocalSharding.layer.pipe(
    Layer.provide(LocalSharding.layerRemote(options.remote)),
    Layer.provide(KeyValueMessageStorage.layer({ key: options.outboxKey })),
    Layer.provide(ShardingConfig.layer({ entityMessagePollInterval: "1 second" })),
  )
