import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Reactive } from "spar"
import { Choice } from "../src/headless/Choice.ts"
import * as Headless from "../src/headless/index.ts"

const actions = [
  { value: "home", label: "Home" },
  { value: "settings", label: "Settings" },
  { value: "search", label: "Search docs" },
  { value: "secret", label: "Secret", disabled: true },
]

const Action = Effect.fn("Action")(
  function* (props: {
    readonly command: Headless.Command.Command
    readonly choice: Reactive.Reactive<Choice>
  }) {
    const part = yield* Headless.Command.option(props.command, props.choice)

    return { part, choice: UiState.value(props.choice) }
  },
  Effect.map(View.of(({ part, choice }) => <li use={part}>{choice.label}</li>)),
  Props.of({ command: Headless.Command.Command, choice: Props.Reactive(Choice) }),
)

type Shown = { readonly limit?: number; readonly empty?: string; readonly locale?: string }

export const Palette = (showing: Shown) =>
  Effect.fn("Palette")(
    function* () {
      const chosen = yield* UiState.make("chosen", Schema.String, "")
      const command = yield* Headless.Command.make({
        ...showing,
        label: "Spotlight",
        choices: actions,
        onChoose: (choice) => UiState.set(chosen, choice.value),
      })

      return { command, shown: command.shown, said: command.said, chosen: UiState.value(chosen) }
    },
    Effect.map(
      View.of(({ command, shown, said, chosen }) => (
        <main>
          <input use={command.input} />
          <ul use={command.list}>
            {shown.map((choice) => (
              <Action key={choice.value} command={command} choice={View.live(choice)} />
            ))}
          </ul>
          <p use={command.status}>{said}</p>
          <output aria-label="Chosen">{chosen}</output>
        </main>
      )),
    ),
  )
