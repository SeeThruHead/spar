import "@spar/ui/styles.css"
import "./app.css"
import { Effect, Layer } from "effect"
import { App, Router } from "spar"
import { Toast } from "@spar/ui"
import { layer as pleat } from "@spar/ui-pleat"
import { outbox } from "./ChannelStories.tsx"
import { Shell } from "./Shell.ts"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))

  return yield* App.mount(Shell, {
    target,
    layer: Layer.mergeAll(Router.Router.layerBrowser, Toast.Toasts.layer, pleat, outbox),
  })
})

Effect.runFork(program)
