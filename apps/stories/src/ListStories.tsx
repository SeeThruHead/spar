import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { Combobox, Listbox, MultiCombobox, MultiListbox } from "@spar/ui"
import type { Choice } from "@spar/ui"

const foods: ReadonlyArray<Choice> = [
  { value: "apple", label: "Apple", group: "Fruit" },
  { value: "acai", label: "Açaí", group: "Fruit" },
  { value: "apricot", label: "Apricot", group: "Fruit", disabled: true },
  { value: "carrot", label: "Carrot", group: "Roots" },
  { value: "beet", label: "Beet", group: "Roots" },
]

const Several = Schema.Array(Schema.String)

export const ListStory = Effect.fn("ListStory")(
  function* () {
    const one = yield* UiState.make("one", Schema.String, "")
    const found = yield* UiState.make("found", Schema.String, "")
    const some = yield* UiState.make("some", Several, [])
    const chips = yield* UiState.make("chips", Several, ["apple"])

    return {
      one,
      found,
      some,
      chips,
      someSaid: Reactive.map(some, (values) => values.join(", ")),
      chipsSaid: Reactive.map(chips, (values) => values.join(", ")),
      onOne: (next: string) => UiState.set(one, next),
      onFound: (next: string) => UiState.set(found, next),
      onSome: (next: ReadonlyArray<string>) => UiState.set(some, next),
      onChips: (next: ReadonlyArray<string>) => UiState.set(chips, next),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Lists</h1>
        <Listbox
          label="Grouped"
          name="grouped"
          choices={foods}
          placeholder="Pick one"
          value={props.one}
          onChange={props.onOne}
        />
        <MultiListbox
          label="Some"
          name="some"
          choices={foods}
          placeholder="Pick some"
          value={props.some}
          onChange={props.onSome}
        />
        <Combobox
          label="Found"
          name="found"
          choices={foods}
          value={props.found}
          onChange={props.onFound}
          empty="Nothing like that"
        />
        <MultiCombobox
          label="Chips"
          name="chips"
          choices={foods}
          value={props.chips}
          onChange={props.onChips}
          empty="Nothing like that"
        />
        <p>
          Grouped: <output aria-label="Is grouped">{props.one}</output>
        </p>
        <p>
          Some: <output aria-label="Is some">{props.someSaid}</output>
        </p>
        <p>
          Found: <output aria-label="Is found">{props.found}</output>
        </p>
        <p>
          Chips: <output aria-label="Are chips">{props.chipsSaid}</output>
        </p>
      </section>
    )),
  ),
)
