import { Effect, pipe } from "effect"
import { View } from "spar"
import { MailApi } from "../src/server/MailApi.ts"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Loaded = Effect.fn("Thread")(function* ({ id }: { readonly id: string }) {
  const api = yield* MailApi
  const thread = yield* api.loadThread(id)

  return { id: thread.id }
}, Effect.map(ThreadSkeleton))

export const Waiting = pipe(Loaded, View.pending(ThreadSkeleton))
