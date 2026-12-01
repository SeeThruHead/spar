import { Effect, Layer, Schema } from "effect"
import { SecureRandom } from "effect/crypto"
import { KeyValueStore } from "effect/persistence"
import { Outbox, Reactive, UiState } from "spar"

const Words = Schema.Struct({ words: Schema.String })

export const outbox = Outbox.Outbox.layer.pipe(
  Layer.provide(Outbox.layerBrowser),
  Layer.provide(KeyValueStore.layerStorage(() => localStorage)),
  Layer.provideMerge(SecureRandom.layerWebCrypto),
)

export const ChannelStory = Effect.fn("ChannelStory")(
  function* () {
    const sent = yield* UiState.make("sent", Schema.Array(Schema.String), [])
    const channelOf = (name: string) =>
      Outbox.channel(
        `stories/${name}`,
        Words,
        Effect.fnUntraced(function* ({ words }: typeof Words.Type) {
          yield* UiState.update(sent, (all) => [...all, `${name}: ${words}`])
        }),
      )
    const changes = yield* channelOf("changes")
    const rooms = yield* channelOf("rooms")
    const waiting = yield* Outbox.Outbox

    return {
      sent: Reactive.map(sent, (all) => all.join(", ")),
      waiting: waiting.pending,
      onChange: changes({ words: "a change" }),
      onRoom: rooms({ words: "a room" }),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Channels</h1>
      <button type="button" class="spar-button" onClick={props.onChange}>
        Send a change
      </button>
      <button type="button" class="spar-button" onClick={props.onRoom}>
        Send a room
      </button>
      <p>
        Sent by this tab: <output aria-label="Sent by this tab">{props.sent}</output>
      </p>
      <p>
        Waiting: <output aria-label="Waiting">{props.waiting}</output>
      </p>
    </section>
  )),
)
