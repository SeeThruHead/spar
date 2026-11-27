import { Layer } from "effect"
import { SecureRandom } from "effect/crypto"
import { Component, Outbox, Tabs } from "spar"
import * as Devtools from "spar/devtools"
import { Counter } from "./counter/Counter.tsx"
import { CounterStore } from "./counter/CounterStore.ts"
import { MailApi } from "./server/MailApi.ts"
import { MailStoreLive } from "./mail/MailStore.ts"
import { Mail } from "./mail/Thread.tsx"
import { Todos } from "./todos/Todos.tsx"
import { TodoStore } from "./todos/TodoStore.ts"

export const Root = Component.make({}, function Root() {
  return (
    <main>
      <h1>Spar demo</h1>
      <Counter />
      <Todos />
      <Mail />
      <Devtools.Panel />
    </main>
  )
})

export const layer = Layer.mergeAll(CounterStore.layer, TodoStore.layerSaved, MailStoreLive).pipe(
  Layer.provideMerge(Layer.mergeAll(MailApi.layer, Outbox.Outbox.layer, Devtools.layer)),
  Layer.provide(Outbox.layerBrowser),
  Layer.provide(Tabs.layerBrowser),
  Layer.provide(SecureRandom.layerWebCrypto),
)
