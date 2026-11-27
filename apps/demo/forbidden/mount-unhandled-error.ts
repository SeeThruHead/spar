import { App, Component } from "spar"
import { MailApi } from "../src/server/MailApi.ts"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Thread = Component.make(
  {},
  function* Thread() {
    const api = yield* MailApi
    const thread = yield* api.loadThread("welcome")

    return { id: thread.id }
  },
  ThreadSkeleton.view,
)

export const program = App.mount(Thread, { target: document.body, layer: MailApi.layer })
