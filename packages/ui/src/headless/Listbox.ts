import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Overlay, Part, Props, Reactive } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import { focusAt, target } from "../roving.ts"
import { Choice, labelOf } from "./Choice.ts"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Listbox = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  choices: Schema.Array(Choice),
  value: Props.Reactive(Schema.String),
  anchor: Props.Handle,
  onChoose: Props.Callback(Schema.String),
  onClose: Props.Callback(Held.Reason),
})

export type Listbox = typeof Listbox.Type

const startsWith = (choice: Choice, typed: string): boolean =>
  choice.label.toLowerCase().startsWith(typed.toLowerCase())

const typedTo = (
  choices: ReadonlyArray<Choice>,
  typed: string,
  from: number,
): Option.Option<number> =>
  Array.findFirstIndex([...choices.slice(from + 1), ...choices.slice(0, from + 1)], (choice) =>
    startsWith(choice, typed),
  ).pipe(Option.map((offset) => (from + 1 + offset) % choices.length))

const moveTo = (
  choices: ReadonlyArray<Choice>,
  key: string,
  index: number,
): Option.Option<number> =>
  Option.orElse(target(key, index, choices.length), () =>
    key.length === 1 ? typedTo(choices, key, index) : Option.none(),
  )

const choosing: ReadonlySet<string> = new Set(["Enter", " "])

const opening: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Held.Given<string> | null
  },
) {
  const ids = yield* Ids
  const id = yield* ids.next
  const chosen = yield* Held.make("value", Schema.String, "", options.value)
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)

  return {
    id,
    label: options.label,
    choices: options.choices,
    value: chosen.value,
    text: Reactive.map(chosen.value, (value) => labelOf(options.choices, value)),
    open: held.value,
    anchor,
    onChoose: (value: string): Action => chosen.ask(value, "choose"),
    onClose,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      role: "combobox",
      "aria-label": options.label,
      "aria-haspopup": "listbox",
      "aria-controls": id,
      "aria-expanded": held.value,
      "data-state": state,
      onClick: onToggle,
      onKeydown: (event) =>
        opening.has(event.key) ? [Events.cancel(event), held.ask(true, "key")] : [],
    }),
    field: Part.forInput({ type: "hidden", name: options.name, value: chosen.value }),
  }
})

export const popup = Effect.fnUntraced(function* (listbox: Listbox) {
  const { choices, onChoose, onClose } = listbox
  const handles = yield* Effect.forEach(choices, () => Handle.make)
  const place = yield* Overlay.position(listbox.anchor)
  const current = yield* listbox.value.get
  const start = Option.getOrElse(
    Array.findFirstIndex(choices, (choice) => choice.value === current),
    () => 0,
  )

  yield* Overlay.dismissable({ onDismiss: onClose, anchor: listbox.anchor })
  yield* Effect.forEach(Option.toArray(Array.get(handles, start)), Overlay.initialFocus)

  const keyed = (event: KeyboardEvent, choose: Action, index: number): Action => {
    if (event.key === "Tab") return onClose("key")
    if (choosing.has(event.key)) return [Events.cancel(event), choose]

    return Option.match(moveTo(choices, event.key, index), {
      onNone: () => [],
      onSome: (next) => focusAt(handles, next),
    })
  }

  return {
    part: Part.make({
      id: listbox.id,
      role: "listbox",
      "aria-label": listbox.label,
      "data-state": "open",
      style: place,
    }),
    options: Array.zip(choices, handles).map(([choice, handle], index) => {
      const choose = [onChoose(choice.value), onClose("choose")]

      return {
        ...choice,
        part: Part.make({
          ref: handle,
          role: "option",
          tabIndex: -1,
          "aria-selected": Reactive.map(listbox.value, (value) => value === choice.value),
          onClick: choose,
          onKeydown: (event) => keyed(event, choose, index),
        }),
      }
    }),
  }
})
