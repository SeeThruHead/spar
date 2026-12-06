import { Effect, pipe, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Held, Reactive } from "spar"
import { Autocomplete, Combobox, Listbox } from "../src/index.ts"
import { Choice } from "../src/headless/Choice.ts"
import * as Headless from "../src/headless/index.ts"

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "mango", label: "Mango" },
]

const OwnOption = Effect.fn("OwnOption")(
  function* (props: {
    readonly list: Headless.Combobox.Combobox
    readonly choice: Reactive.Reactive<Choice>
  }) {
    const part = yield* Headless.Combobox.option(props.list, props.choice)

    return { part, choice: UiState.value(props.choice) }
  },
  Effect.map(View.of(({ part, choice }) => <div use={part}>{choice.label}</div>)),
  Props.of({ list: Headless.Combobox.Combobox, choice: Props.Reactive(Choice) }),
)

const OwnSuggestions = pipe(
  Effect.fn("OwnSuggestions")(
    function* ({ list }: { readonly list: Headless.Combobox.Combobox }) {
      const popup = yield* Headless.Combobox.popup(list)

      return { popup, list, shown: UiState.value(list.shown) }
    },
    Effect.map(
      View.of((props) => (
        <section use={props.popup}>
          {props.shown.map((choice) => (
            <OwnOption key={choice.value} list={props.list} choice={View.live(choice)} />
          ))}
        </section>
      )),
    ),
    Props.of({ list: Headless.Combobox.Combobox }),
  ),
  View.portal,
)

const OwnList = pipe(
  Effect.fn("OwnList")(
    function* ({ listbox }: { readonly listbox: Headless.Listbox.Listbox }) {
      return yield* Headless.Listbox.popup(listbox)
    },
    Effect.map(
      View.of(({ part, options }) => (
        <section use={part}>
          {options.map((option) => (
            <div key={option.value} use={option.part}>
              {option.label}
            </div>
          ))}
        </section>
      )),
    ),
    Props.of({ listbox: Headless.Listbox.Listbox }),
  ),
  View.portal,
)

export const OwnLists = Effect.fn("OwnLists")(
  function* () {
    const given = { name: "fruit", choices: fruits, value: null, open: null }
    const listbox = yield* Headless.Listbox.make({ ...given, label: "List" })
    const combobox = yield* Headless.Combobox.make({ ...given, label: "Combo" })
    const autocomplete = yield* Headless.Autocomplete.make({
      label: "Auto",
      name: "auto",
      suggestions: ["Paris", "Parma"],
      value: null,
      open: null,
    })

    return {
      listbox,
      listOpen: listbox.open,
      combobox,
      comboOpen: combobox.open,
      autocomplete,
      autoOpen: autocomplete.open,
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button use={props.listbox.trigger}>{props.listbox.text}</button>
        <input use={props.listbox.field} />
        {props.listOpen ? <OwnList listbox={props.listbox} /> : null}
        <input use={props.combobox.input} />
        <input use={props.combobox.field} data-field="combo" />
        {props.comboOpen ? <OwnSuggestions list={props.combobox} /> : null}
        <input use={props.autocomplete.input} />
        {props.autoOpen ? <OwnSuggestions list={props.autocomplete} /> : null}
      </main>
    )),
  ),
)

export const ReadOnlyList = Effect.fn("ReadOnlyList")(
  function* () {
    const listbox = yield* Headless.Listbox.make({
      name: "fruit",
      label: "Fruit",
      choices: fruits,
      value: null,
      open: null,
      readOnly: true,
    })

    return { listbox, open: listbox.open }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button use={props.listbox.trigger}>{props.listbox.text}</button>
        <input use={props.listbox.field} />
        {props.open ? <OwnList listbox={props.listbox} /> : null}
      </main>
    )),
  ),
)

type Refusing = { readonly value: boolean; readonly open: boolean; readonly startsOpen: boolean }

export const Lists = Effect.fn("Lists")(
  function* ({ which, refusing }: { readonly which: string; readonly refusing: Refusing }) {
    const asked = yield* UiState.make("asked", Schema.String, "")
    const fruit = yield* UiState.make("fruit", Schema.String, "apple")
    const city = yield* UiState.make("city", Schema.String, "")
    const shown = yield* UiState.make("shown", Schema.Boolean, refusing.startsOpen)
    const open: Held.Given<boolean> = {
      value: shown,
      onAsk: (next, reason) => [
        UiState.update(asked, (now) => `${now}${next} ${reason}, `),
        refusing.open ? [] : UiState.set(shown, next),
      ],
    }

    return {
      which,
      asked,
      fruit,
      city,
      open,
      onChange: (next: string) => (refusing.value ? [] : UiState.set(fruit, next)),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        {props.which === "listbox" ? (
          <Listbox
            label="Fruit"
            name="fruit"
            choices={fruits}
            value={props.fruit}
            onChange={props.onChange}
            open={props.open}
          />
        ) : null}
        {props.which === "combobox" ? (
          <Combobox
            label="Fruit"
            name="fruit"
            choices={fruits}
            value={props.fruit}
            onChange={props.onChange}
            open={props.open}
          />
        ) : null}
        {props.which === "autocomplete" ? (
          <Autocomplete
            label="City"
            name="city"
            suggestions={["Paris", "Parma"]}
            value={props.city}
            open={props.open}
          />
        ) : null}
        <output aria-label="asked">{props.asked}</output>
        <output aria-label="fruit">{props.fruit}</output>
      </main>
    )),
  ),
)
