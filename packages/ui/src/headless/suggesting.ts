import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Overlay, Part, Props, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import { target } from "../roving.ts"
import { Choice } from "./Choice.ts"
import { stateOf } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Suggesting = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  choices: Schema.Array(Choice),
  shown: Props.Reactive(Schema.Array(Choice)),
  active: Props.Reactive(Schema.NullOr(Schema.String)),
  anchor: Props.Handle,
  onChoose: Props.Callback(Choice),
  onClose: Props.Callback(Held.Reason),
})

export type Suggesting = typeof Suggesting.Type

export const matching = (choices: ReadonlyArray<Choice>, typed: string): ReadonlyArray<Choice> =>
  choices.filter((choice) => choice.label.toLowerCase().includes(typed.trim().toLowerCase()))

const stepping: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const steppedTo = (key: string, active: number, count: number): number => {
  if (count === 0) return -1
  if (active < 0) return key === "ArrowUp" ? count - 1 : 0

  return Option.getOrElse(target(key, active, count), () => active)
}

const idOf = (listId: string, choices: ReadonlyArray<Choice>, value: string): string =>
  `${listId}-${choices.findIndex((choice) => choice.value === value)}`

type Now = {
  readonly isOpen: boolean
  readonly shown: ReadonlyArray<Choice>
  readonly index: number
}

const isListed = ({ isOpen, shown }: Now): boolean => isOpen && shown.length > 0

const activeIn = (now: Now): Option.Option<Choice> =>
  isListed(now) ? Array.get(now.shown, now.index) : Option.none()

export const suggesting = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly choices: ReadonlyArray<Choice>
    readonly text: Held.HeldText["text"]
    readonly startsAt: -1 | 0
    readonly onText: (typed: string) => Action
    readonly onChosen: (choice: Choice) => Action
    readonly onNone: "leave" | "close"
  },
) {
  const ids = yield* Ids
  const id = yield* ids.next
  const held = yield* Held.make("open", Schema.Boolean, false, options.open)
  const active = yield* UiState.make("active", Schema.Int, -1)
  const anchor = yield* Handle.make
  const shown = Reactive.map(options.text, (typed) => matching(options.choices, typed))
  const listed = yield* Reactive.zip(held.value, shown)
  const all = yield* Reactive.zip(listed, active)
  const now = Reactive.map(all, ([[isOpen, choices], index]): Now => ({
    isOpen,
    shown: choices,
    index,
  }))
  const onClose = (reason: Held.Reason): Action => [
    held.ask(false, reason),
    UiState.set(active, -1),
  ]
  const onChoose = (choice: Choice): Action => [
    options.onChosen(choice),
    onClose("choose"),
    Handle.focus(anchor),
  ]
  const entered = (event: KeyboardEvent, state: Now): Action =>
    Option.match(activeIn(state), {
      onNone: () => (options.onNone === "close" ? onClose("key") : []),
      onSome: (choice) => [Events.cancel(event), onChoose(choice)],
    })
  const escaped = (state: Now): Action => (isListed(state) ? [] : onClose("escape"))
  const keyed = (event: KeyboardEvent, state: Now): Action => {
    if (stepping.has(event.key)) {
      const from = state.isOpen ? state.index : -1

      return [
        Events.cancel(event),
        held.ask(true, "key"),
        UiState.set(active, steppedTo(event.key, from, state.shown.length)),
      ]
    }
    if (!state.isOpen) return []
    if (event.key === "Escape") return [Events.cancel(event), escaped(state)]

    return event.key === "Enter" ? entered(event, state) : []
  }
  const isOpen = UiState.value(Reactive.map(now, isListed))
  const activeValue = Reactive.map(now, (state) =>
    Option.getOrNull(Option.map(activeIn(state), ({ value }) => value)),
  )

  return {
    id,
    label: options.label,
    choices: options.choices,
    shown: UiState.value(shown),
    active: activeValue,
    open: isOpen,
    anchor,
    onChoose,
    onClose,
    input: {
      ref: anchor,
      type: "text",
      role: "combobox",
      "aria-label": options.label,
      "aria-autocomplete": "list",
      "aria-controls": id,
      "aria-expanded": isOpen,
      "aria-activedescendant": Reactive.map(activeValue, (value) =>
        value === null ? null : idOf(id, options.choices, value),
      ),
      "data-state": Reactive.map(isOpen, stateOf),
      autocomplete: "off",
      value: options.text,
      onInput: (event: InputEvent & { readonly currentTarget: HTMLInputElement }): Action => [
        options.onText(event.currentTarget.value),
        held.ask(true, "type"),
        UiState.set(active, options.startsAt),
      ],
      onKeydown: (event: KeyboardEvent): Action =>
        Effect.map(now.get, (state) => keyed(event, state)),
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
    "data-state": "open",
    style: place,
  })
})

export const option = Effect.fnUntraced(function* (
  list: Suggesting,
  choice: Reactive.Reactive<Choice>,
) {
  const both = yield* Reactive.zip(choice, list.active)

  return Part.make({
    id: Reactive.map(choice, ({ value }) => idOf(list.id, list.choices, value)),
    role: "option",
    "aria-selected": Reactive.map(both, ([{ value }, active]) => value === active),
    onClick: Effect.map(choice.get, list.onChoose),
  })
})
