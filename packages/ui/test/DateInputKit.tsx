import { Effect, pipe, Schema } from "effect"
import { Props, Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

type Setup = Omit<Headless.DateField.Options, "id" | "name" | "locale" | "value" | "dropdown"> & {
  readonly initial?: string
  readonly locale?: string
  readonly dropdown?: boolean | "kept open"
}

const Panel = pipe(
  Effect.fn("DateInputPanel")(
    function* ({ dropdown }: { readonly dropdown: Headless.DateField.Dropdown }) {
      return {
        popup: yield* Headless.DateField.popup(dropdown),
        pick: dropdown.day.onAsk("2026-03-05", "choose"),
      }
    },
    Effect.map((props) => (
      <aside use={props.popup}>
        <button onClick={props.pick}>March 5</button>
      </aside>
    )),
    Props.of({ dropdown: Headless.DateField.Dropdown }),
  ),
  View.portal,
)

export const DateInput = ({ initial, locale, dropdown, ...setup }: Setup = {}) =>
  Effect.fn("DateInput")(
    function* () {
      const value = yield* UiState.make("picked", Schema.String, initial ?? "")
      const asked = yield* UiState.make("asked", Schema.Array(Schema.String), [])
      const open = yield* UiState.make("open", Schema.Boolean, false)
      const keptOpen = {
        value: open,
        onAsk: (next: boolean) => (next ? UiState.set(open, true) : []),
      }
      const field = yield* Headless.DateField.make({
        ...setup,
        id: "when",
        name: "when",
        locale: locale ?? "en-US",
        value: {
          value,
          onAsk: (next) => [
            UiState.set(value, next),
            UiState.update(asked, (all) => [...all, next]),
          ],
        },
        ...(dropdown === undefined || dropdown === false
          ? {}
          : { dropdown: { label: "When", open: dropdown === true ? null : keptOpen } }),
      })

      return {
        field,
        open: field.open,
        asked: Reactive.map(UiState.value(asked), (all) => all.join(" ")),
      }
    },
    Effect.map(
      View.of((props) => (
        <main>
          <label use={props.field.label}>When</label>
          <input use={props.field.input} />
          <button use={props.field.clear}>×</button>
          <input use={props.field.field} />
          <p use={props.field.alert}>{props.field.problem}</p>
          <output aria-label="Asked">{props.asked}</output>
          <button>Elsewhere</button>
          {props.open ? <Panel dropdown={props.field.dropdown} /> : null}
        </main>
      )),
    ),
  )
