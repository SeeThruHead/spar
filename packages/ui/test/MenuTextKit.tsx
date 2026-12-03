import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { Menu } from "../src/index.ts"

export const Assignees = Effect.fn("Assignees")(
  function* () {
    const ada = yield* UiState.make("ada", Schema.Boolean, false)
    const shown = Reactive.map(ada, (is) => (is ? "Ada" : "Nobody"))

    return {
      shown: UiState.value(shown),
      items: [
        {
          kind: "check" as const,
          label: "Ada",
          checked: UiState.value(ada),
          onChoose: UiState.update(ada, (is) => !is),
        },
      ],
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Menu label="Assignees" text={View.live(props.shown)} items={props.items} />
      </main>
    )),
  ),
)
