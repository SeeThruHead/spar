import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { Autocomplete, Combobox, Listbox, MultiCombobox, MultiListbox } from "../src/index.ts"
import type { Choice } from "../src/index.ts"
import { Values } from "../src/headless/Choice.ts"

export const foods: ReadonlyArray<Choice> = [
  { value: "apple", label: "Apple", group: "Fruit" },
  { value: "acai", label: "Açaí", group: "Fruit" },
  { value: "apricot", label: "Apricot", group: "Fruit", disabled: true },
  { value: "carrot", label: "Carrot", group: "Roots" },
  { value: "bread", label: "Bread" },
]

const mixed: ReadonlyArray<Choice> = [
  { value: "apple", label: "Apple", group: "Fruit" },
  { value: "carrot", label: "Carrot", group: "Roots" },
  { value: "acai", label: "Açaí", group: "Fruit" },
]

type Given = {
  readonly which: string
  readonly start: string
  readonly starts: ReadonlyArray<string>
  readonly answers: "now" | "late" | "never"
}

export const ListGaps = Effect.fn("ListGaps")(
  function* ({ which, start, starts, answers }: Given) {
    const one = yield* UiState.make("one", Schema.String, start)
    const many = yield* UiState.make("many", Values, starts)
    const text = yield* UiState.make("text", Schema.String, "")
    const set = (value: string) => {
      if (answers === "never") return []

      return answers === "now"
        ? UiState.set(one, value)
        : Effect.as(Effect.sleep("60 millis"), UiState.set(one, value))
    }

    return {
      which,
      one,
      many,
      text,
      said: Reactive.map(many, (values) => values.join(",")),
      onOne: set,
      onMany: (values: ReadonlyArray<string>) => UiState.set(many, values),
      onBread: UiState.set(one, "bread"),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        {props.which === "listbox" ? (
          <Listbox
            label="Food"
            name="food"
            choices={foods}
            placeholder="Pick one"
            value={props.one}
            onChange={props.onOne}
          />
        ) : null}
        {props.which === "multi listbox" ? (
          <MultiListbox
            label="Food"
            name="food"
            choices={foods}
            placeholder="Pick some"
            value={props.many}
            onChange={props.onMany}
          />
        ) : null}
        {props.which === "mixed listbox" ? (
          <Listbox
            label="Food"
            name="food"
            choices={mixed}
            value={props.one}
            onChange={props.onOne}
          />
        ) : null}
        {props.which === "mixed combobox" ? (
          <Combobox
            label="Food"
            name="food"
            choices={mixed}
            value={props.one}
            onChange={props.onOne}
          />
        ) : null}
        {props.which === "bare multi listbox" ? (
          <MultiListbox
            label="Food"
            name="food"
            choices={foods}
            value={props.many}
            onChange={props.onMany}
          />
        ) : null}
        {props.which === "combobox" ? (
          <Combobox
            label="Food"
            name="food"
            choices={foods}
            value={props.one}
            onChange={props.onOne}
            empty="Nothing like that"
          />
        ) : null}
        {props.which === "own filter" ? (
          <Combobox
            label="Food"
            name="food"
            choices={foods}
            value={props.one}
            onChange={props.onOne}
            filter={(choice: Choice, typed: string) => choice.value.endsWith(typed)}
          />
        ) : null}
        {props.which === "turkish" ? (
          <Combobox
            label="Food"
            name="food"
            choices={[
              { value: "i", label: "Isparta" },
              { value: "d", label: "İzmir" },
            ]}
            value={props.one}
            onChange={props.onOne}
            locale="tr"
          />
        ) : null}
        {props.which === "multi combobox" ? (
          <MultiCombobox
            label="Food"
            name="food"
            choices={foods}
            value={props.many}
            onChange={props.onMany}
            empty="Nothing like that"
          />
        ) : null}
        {props.which === "autocomplete" ? (
          <Autocomplete
            label="Food"
            name="food"
            suggestions={["Apple", "Açaí"]}
            value={props.text}
            empty="No such food"
          />
        ) : null}
        <button onClick={props.onBread}>Set bread</button>
        <output aria-label="one">{props.one}</output>
        <output aria-label="many">{props.said}</output>
      </main>
    )),
  ),
)
