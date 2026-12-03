import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import type { Held } from "spar"
import * as Headless from "../src/headless/index.ts"

export const OwnPanel = (label: string | undefined) =>
  Effect.fn("OwnPanel")(
    function* () {
      const open = yield* UiState.make("open", Schema.Boolean, true)
      const closed = yield* UiState.make("closed", Schema.String, "")
      const onClose = (reason: Held.Reason) => [
        UiState.set(closed, reason),
        UiState.set(open, false),
      ]
      const parts = Headless.Dialog.panel({
        id: "news",
        onClose,
        ...(label === undefined ? {} : { label }),
      })

      return { ...parts, open: UiState.value(open), closed: UiState.value(closed) }
    },
    Effect.map(
      View.of((props) => (
        <main>
          <p>Outside</p>
          {props.open ? (
            <section use={props.part}>
              <h2 use={props.title}>What is new</h2>
              <button use={props.close}>Close</button>
            </section>
          ) : null}
          <output aria-label="Closed by">{props.closed}</output>
        </main>
      )),
    ),
  )
