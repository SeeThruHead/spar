import { Schema, pipe } from "effect"
import { Component, View } from "spar"
import { MailApi } from "../src/server/MailApi.ts"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Loaded = Component.make(
  { id: Schema.String },
  function* Thread({ id }) {
    const api = yield* MailApi
    const thread = yield* api.loadThread(id)

    return { id: thread.id }
  },
  ThreadSkeleton.view,
)

export const Waiting = pipe(Loaded, View.pending(ThreadSkeleton))
