import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const Box = Props.view({
  label: Schema.String,
  checked: Schema.Boolean,
  mixed: Schema.Boolean,
  disabled: Schema.Boolean,
  onToggle: Props.Callback(Schema.Boolean),
})(({ label, checked, mixed, disabled, onToggle }) => (
  <label>
    <input use={Headless.Controls.check({ checked, mixed, disabled, onToggle })} />
    {label}
  </label>
))

export const Checks = Effect.fn("Checks")(
  function* () {
    const all = yield* UiState.make("all", Schema.Boolean, false)
    const some = yield* UiState.make("some", Schema.Boolean, true)

    return {
      all,
      some,
      isAll: UiState.value(all),
      isSome: UiState.value(some),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Box
          label="Everyone"
          checked={props.isAll}
          mixed={props.isSome}
          disabled={false}
          onToggle={(checked) => [UiState.set(props.all, checked), UiState.set(props.some, false)]}
        />
        <Box label="Locked" checked={true} mixed={false} disabled={true} onToggle={() => []} />
      </main>
    )),
  ),
)
