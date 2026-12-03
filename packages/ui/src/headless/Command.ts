import { Array, Effect, Option, Schema } from "effect"
import { Events, Part, Props, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import { Choice, containing, isOff } from "./Choice.ts"
import { idOf, matching, steppedTo } from "./suggesting.ts"
import type { Matching } from "./suggesting.ts"

export const Command = Schema.Struct({
  id: Schema.String,
  choices: Schema.Array(Choice),
  active: Props.Reactive(Schema.NullOr(Schema.String)),
  onChoose: Props.Callback(Choice),
})

export type Command = typeof Command.Type

const stepping: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

type Now = readonly [ReadonlyArray<Choice>, number]

const activeIn = ([shown, index]: Now): Option.Option<Choice> => Array.get(shown, index)

export const make = Effect.fnUntraced(function* (
  options: Matching & {
    readonly label: string
    readonly choices: ReadonlyArray<Choice>
    readonly limit?: number
    readonly onChoose: (choice: Choice) => Action
  },
) {
  const { choices, empty = "", filter, limit, locale = "en" } = options
  const ids = yield* Ids
  const id = yield* ids.next
  const typed = yield* UiState.make("typed", Schema.String, "")
  const active = yield* UiState.make("active", Schema.Int, -1)
  const shown = Reactive.map(typed, (now) =>
    matching(choices, now, filter ?? containing(locale)).slice(0, limit),
  )
  const now = yield* Reactive.zip(shown, active)
  const activeValue = Reactive.map(now, (state) =>
    Option.getOrNull(Option.map(activeIn(state), ({ value }) => value)),
  )
  const onChoose = (choice: Choice): Action => (isOff(choice) ? [] : options.onChoose(choice))
  const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
    const state = yield* now.get

    if (stepping.has(event.key)) {
      return [
        Events.cancel(event),
        UiState.set(active, steppedTo(event.key, state[1], state[0].length)),
      ]
    }
    if (event.key !== "Enter") return []

    return Option.match(activeIn(state), {
      onNone: () => [],
      onSome: (choice) => [Events.cancel(event), onChoose(choice)],
    })
  })

  return {
    id,
    choices,
    shown: UiState.value(shown),
    active: activeValue,
    onChoose,
    status: Part.make({ role: "status" }),
    said: Reactive.map(shown, (inside) => (inside.length === 0 ? empty : "")),
    list: Part.make({ id, role: "listbox", "aria-label": options.label }),
    input: Part.forInput({
      type: "text",
      role: "combobox",
      "aria-label": options.label,
      "aria-autocomplete": "list",
      "aria-controls": id,
      "aria-expanded": Reactive.map(shown, (inside) => inside.length > 0),
      "aria-activedescendant": Reactive.map(activeValue, (value) =>
        value === null ? null : idOf(id, choices, value),
      ),
      autocomplete: "off",
      value: typed,
      onInput: (event: InputEvent & { readonly currentTarget: HTMLInputElement }): Action => [
        UiState.set(typed, event.currentTarget.value),
        UiState.set(active, -1),
      ],
      onKeydown: (event: KeyboardEvent): Action => (event.isComposing ? [] : keyed(event)),
    }),
  }
})

export const option = Effect.fnUntraced(function* (
  command: Command,
  choice: Reactive.Reactive<Choice>,
) {
  const both = yield* Reactive.zip(choice, command.active)
  const isActive = Reactive.map(both, ([{ value }, active]) => value === active)

  return Part.make({
    id: Reactive.map(choice, ({ value }) => idOf(command.id, command.choices, value)),
    role: "option",
    "aria-selected": isActive,
    "aria-disabled": Reactive.map(choice, (now) => (isOff(now) ? true : null)),
    "data-highlighted": Reactive.map(isActive, (is) => (is ? "" : null)),
    onClick: Effect.map(choice.get, command.onChoose),
  })
})
