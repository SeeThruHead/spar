import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Overlay, Part, Props, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import { target } from "../roving.ts"
import { Choice, Values, containing, groupsOf, inGroups, isOff } from "./Choice.ts"
import type { Filter } from "./Choice.ts"
import { stateOf } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Suggesting = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  choices: Schema.Array(Choice),
  shown: Props.Reactive(Schema.Array(Choice)),
  values: Props.Reactive(Values),
  several: Schema.Boolean,
  active: Props.Reactive(Schema.NullOr(Schema.String)),
  anchor: Props.Handle,
  onChoose: Props.Callback(Choice),
  onClose: Props.Callback(Held.Reason),
})

export type Suggesting = typeof Suggesting.Type

export type Matching = {
  readonly filter?: Filter
  readonly locale?: string
  readonly empty?: string
}

export const matching = (
  choices: ReadonlyArray<Choice>,
  typed: string,
  filter: Filter = containing("en"),
): ReadonlyArray<Choice> => choices.filter((choice) => filter(choice, typed))

const stepping: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const steppedTo = (key: string, active: number, count: number): number => {
  if (count === 0) return -1
  if (active < 0) return key === "ArrowUp" ? count - 1 : 0

  return Option.getOrElse(target(key, active, count), () => active)
}

export const idOf = (listId: string, choices: ReadonlyArray<Choice>, value: string): string =>
  `${listId}-${choices.findIndex((choice) => choice.value === value)}`

type Now = {
  readonly isOpen: boolean
  readonly shown: ReadonlyArray<Choice>
  readonly index: number
}

const isListed = ({ isOpen, shown }: Now): boolean => isOpen && shown.length > 0

const activeIn = (now: Now): Option.Option<Choice> =>
  isListed(now) ? Array.get(now.shown, now.index) : Option.none()

const chosenIn = (shown: ReadonlyArray<Choice>, values: Values): number =>
  shown.findIndex(({ value }) => values.includes(value))

const opensAt = (event: KeyboardEvent, state: Now, chosen: Values): number => {
  const index = chosenIn(state.shown, chosen)

  return index === -1 ? steppedTo(event.key, -1, state.shown.length) : index
}

export const suggesting = Effect.fnUntraced(function* (
  options: OpenOptions &
    Matching & {
      readonly label: string
      readonly choices: ReadonlyArray<Choice>
      readonly text: Held.HeldText["text"]
      readonly typed: Reactive.Reactive<string>
      readonly values: Reactive.Reactive<Values>
      readonly several: boolean
      readonly startsAt: -1 | 0
      readonly onText: (typed: string) => Action
      readonly onChosen: (choice: Choice) => Action
      readonly onBack: Action
      readonly onNone: "leave" | "close"
    },
) {
  const { empty = "", filter, locale = "en", several, values } = options
  const choices = inGroups(options.choices)
  const ids = yield* Ids
  const id = yield* ids.next
  const held = yield* Held.make("open", Schema.Boolean, false, options.open)
  const active = yield* UiState.make("active", Schema.Int, -1)
  const anchor = yield* Handle.make
  const shown = Reactive.map(options.typed, (typed) =>
    matching(choices, typed, filter ?? containing(locale)),
  )
  const listed = yield* Reactive.zip(held.value, shown)
  const all = yield* Reactive.zip(listed, active)
  const now = Reactive.map(all, ([[isOpen, inside], index]): Now => ({
    isOpen,
    shown: inside,
    index,
  }))
  const onClose = (reason: Held.Reason): Action => [
    held.ask(false, reason),
    UiState.set(active, -1),
  ]
  const onChoose = (choice: Choice): Action => {
    if (isOff(choice)) return []

    return [several ? [] : onClose("choose"), Handle.focus(anchor), options.onChosen(choice)]
  }
  const entered = (event: KeyboardEvent, state: Now): Action =>
    Option.match(activeIn(state), {
      onNone: () => (options.onNone === "close" ? onClose("key") : []),
      onSome: (choice) => [Events.cancel(event), onChoose(choice)],
    })
  const escaped = (state: Now): Action => (isListed(state) ? [] : onClose("escape"))
  const stepped = (event: KeyboardEvent, state: Now, chosen: Values): Action => [
    Events.cancel(event),
    held.ask(true, "key"),
    UiState.set(
      active,
      state.isOpen
        ? steppedTo(event.key, state.index, state.shown.length)
        : opensAt(event, state, chosen),
    ),
  ]
  const keyed = (event: KeyboardEvent, state: Now, chosen: Values): Action => {
    if (stepping.has(event.key)) return stepped(event, state, chosen)
    if (!state.isOpen) return []
    if (event.key === "Escape") return [Events.cancel(event), escaped(state)]

    return event.key === "Enter" ? entered(event, state) : []
  }
  const pressed = Effect.fnUntraced(function* (event: KeyboardEvent, isEmpty: boolean) {
    const state = yield* now.get
    const chosen = yield* values.get

    return [isEmpty && event.key === "Backspace" ? options.onBack : [], keyed(event, state, chosen)]
  })
  const isOpen = UiState.value(Reactive.map(now, isListed))
  const activeValue = Reactive.map(now, (state) =>
    Option.getOrNull(Option.map(activeIn(state), ({ value }) => value)),
  )

  return {
    id,
    label: options.label,
    choices,
    shown: UiState.value(shown),
    values,
    several,
    active: activeValue,
    open: isOpen,
    anchor,
    onChoose,
    onClose,
    status: Part.make({ role: "status" }),
    said: Reactive.map(now, ({ isOpen: asked, shown: inside }) =>
      asked && inside.length === 0 ? empty : "",
    ),
    input: {
      ref: anchor,
      type: "text",
      role: "combobox",
      "aria-label": options.label,
      "aria-autocomplete": "list",
      "aria-controls": id,
      "aria-expanded": isOpen,
      "aria-activedescendant": Reactive.map(activeValue, (value) =>
        value === null ? null : idOf(id, choices, value),
      ),
      "data-state": Reactive.map(isOpen, stateOf),
      autocomplete: "off",
      value: options.text,
      onInput: (event: InputEvent & { readonly currentTarget: HTMLInputElement }): Action => [
        options.onText(event.currentTarget.value),
        held.ask(true, "type"),
        UiState.set(active, options.startsAt),
      ],
      onKeydown: (event: KeyboardEvent & { readonly currentTarget: HTMLInputElement }): Action =>
        event.isComposing ? [] : pressed(event, event.currentTarget.value === ""),
    },
  } as const
})

export const popup = Effect.fnUntraced(function* (list: Suggesting) {
  const place = yield* Overlay.position(list.anchor)

  yield* Overlay.dismissable({ onDismiss: list.onClose, anchor: list.anchor })

  return Part.make({
    id: list.id,
    role: "listbox",
    "aria-label": list.label,
    "aria-multiselectable": list.several ? true : null,
    "data-state": "open",
    style: place,
  })
})

export const groups = (list: Suggesting) => Reactive.map(list.shown, groupsOf)

export const group = (label: string): Part.Part =>
  Part.make({
    role: label === "" ? "none" : "group",
    "aria-label": label === "" ? null : label,
  })

export const option = Effect.fnUntraced(function* (
  list: Suggesting,
  choice: Reactive.Reactive<Choice>,
) {
  const marked = yield* Reactive.zip(list.active, list.values)
  const both = yield* Reactive.zip(choice, marked)

  return Part.make({
    id: Reactive.map(choice, ({ value }) => idOf(list.id, list.choices, value)),
    role: "option",
    "aria-selected": Reactive.map(both, ([{ value }, [active, values]]) =>
      list.several ? values.includes(value) : value === active,
    ),
    "aria-disabled": Reactive.map(choice, (now) => (isOff(now) ? true : null)),
    "data-highlighted": Reactive.map(both, ([{ value }, [active]]) =>
      value === active ? "" : null,
    ),
    onClick: Effect.map(choice.get, list.onChoose),
  })
})
