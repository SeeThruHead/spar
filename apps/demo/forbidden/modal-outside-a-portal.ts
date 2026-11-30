import { Effect, Layer } from "effect"
import { App, Overlay } from "spar"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Dialog = Effect.fn("Dialog")(function* () {
  yield* Overlay.modal({ onDismiss: [] })

  return { id: "settings" }
}, Effect.map(ThreadSkeleton))

export const program = App.mount(Dialog, { target: document.body, layer: Layer.empty })
