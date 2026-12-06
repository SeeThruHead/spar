import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

type Setup = {
  readonly active: boolean
  readonly content: "fields" | "autofocus" | "plain" | "disabled"
}

export const Trap = (setup: Setup) =>
  Effect.fn("Trap")(
    function* () {
      const active = yield* UiState.make("active", Schema.Boolean, setup.active)
      const trap = yield* Headless.FocusTrap.make({ active: UiState.value(active) })

      return {
        ...trap,
        content: setup.content,
        onToggle: UiState.update(active, (now) => !now),
      }
    },
    Effect.map(
      View.of((props) => (
        <main>
          <button onClick={props.onToggle}>Toggle</button>
          <div use={props.root} aria-label="Trap">
            {props.content === "fields" ? (
              <div>
                <span tabIndex={-1}>Note</span>
                <input aria-label="First" />
                <input aria-label="Second" />
                <button>Last</button>
              </div>
            ) : null}
            {props.content === "autofocus" ? (
              <div>
                <input aria-label="First" />
                <input aria-label="Second" data-autofocus="" />
              </div>
            ) : null}
            {props.content === "disabled" ? (
              <div>
                <button disabled>Off</button>
                <span tabIndex={-1}>Only focusable</span>
              </div>
            ) : null}
            {props.content === "plain" ? <p>Nothing to focus</p> : null}
          </div>
          <button>Outside</button>
        </main>
      )),
    ),
  )
