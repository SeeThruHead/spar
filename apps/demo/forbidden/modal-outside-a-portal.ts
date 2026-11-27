import { Layer } from "effect"
import { App, Component, Overlay } from "spar"
import { ThreadSkeleton } from "../src/mail/Thread.tsx"

const Dialog = Component.make(
  {},
  function* Dialog() {
    yield* Overlay.modal({ onDismiss: [] })

    return { id: "settings" }
  },
  ThreadSkeleton.view,
)

export const program = App.mount(Dialog, { target: document.body, layer: Layer.empty })
