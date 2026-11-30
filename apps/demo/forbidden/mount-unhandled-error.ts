import { Effect } from "effect"
import { App } from "spar"
import { MailApi } from "../src/server/MailApi.ts"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Thread = Effect.fn("Thread")(function* () {
  const api = yield* MailApi
  const thread = yield* api.loadThread("welcome")

  return { id: thread.id }
}, Effect.map(ThreadSkeleton))

export const program = App.mount(Thread, { target: document.body, layer: MailApi.layer })
