import { Schema } from "effect"
import { Router } from "spar"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const person = Router.route("/people/:name", Schema.Struct({ name: Schema.String }))

export const page = Router.on(person, ThreadSkeleton)
