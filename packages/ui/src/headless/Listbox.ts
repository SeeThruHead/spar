import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Overlay, Part, Props, Reactive } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import { focusAt, target } from "../roving.ts"
import {
  Choice,
  Values,
  groupsOf,
  inGroups,
  isOff,
  labelOf,
  pressedAfter,
  valuesOf,
} from "./Choice.ts"
import type { Chosen } from "./Choice.ts"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"
import { typeahead } from "./typeahead.ts"

export const Listbox = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  choices: Schema.Array(Choice),
  values: Props.Reactive(Values),
  several: Schema.Boolean,
  anchor: Props.Handle,
  onChoose: Props.Callback(Schema.String),
  onClose: Props.Callback(Held.Reason),
})

export type Listbox = typeof Listbox.Type

type Options = OpenOptions & {
  readonly label: string
  readonly name: string
  readonly choices: ReadonlyArray<Choice>
  readonly placeholder?: string
  readonly readOnly?: boolean
}

const choosing: ReadonlySet<string> = new Set(["Enter", " "])

const opening: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

const listing = Effect.fnUntraced(function* (
  options: Options & {
    readonly values: Reactive.Reactive<Values>
    readonly several: boolean
    readonly onChoose: (value: string) => Action
  },
) {
  const { label, placeholder = "", several, values, readOnly = false } = options
  const choices = inGroups(options.choices)
  const ids = yield* Ids
  const id = yield* ids.next
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)
  const typed = yield* typeahead(
    choices.map((choice) => choice.label),
    (index) =>
      Option.toArray(Array.get(choices, index))
        .filter((choice) => !isOff(choice))
        .map(({ value }) => options.onChoose(value)),
  )
  const text = Reactive.map(values, (now) => now.map((each) => labelOf(choices, each)).join(", "))
  const typedFrom = (event: KeyboardEvent): Action =>
    several || readOnly
      ? []
      : Effect.map(values.get, ([now = ""]) =>
          typed(
            event,
            choices.findIndex(({ value }) => value === now),
          ),
        )

  return {
    id,
    label,
    choices,
    values,
    several,
    text: Reactive.map(text, (said) => (said === "" ? placeholder : said)),
    open: held.value,
    anchor,
    onChoose: options.onChoose,
    onClose,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      role: "combobox",
      "aria-label": label,
      "aria-haspopup": "listbox",
      "aria-controls": id,
      "aria-expanded": held.value,
      "data-state": state,
      "data-placeholder": Reactive.map(text, (said) => (said === "" ? "" : null)),
      "aria-readonly": readOnly ? true : null,
      onClick: readOnly ? [] : onToggle,
      onKeydown: (event) =>
        opening.has(event.key) && !readOnly
          ? [Events.cancel(event), held.ask(true, "key")]
          : typedFrom(event),
    }),
  }
})

export const fieldOf = (name: string, value: string): Part.InputPart =>
  Part.forInput({ type: "hidden", name, value })

export const make = Effect.fnUntraced(function* (
  options: Options & { readonly value: Held.Given<string> | null },
) {
  const chosen = yield* Held.make("value", Schema.String, "", options.value)
  const list = yield* listing({
    ...options,
    values: Reactive.map(chosen.value, valuesOf),
    several: false,
    onChoose: (value) => chosen.ask(value, "choose"),
  })

  return {
    ...list,
    value: chosen.value,
    field: Part.forInput({ type: "hidden", name: options.name, value: chosen.value }),
  }
})

export const makeSeveral = Effect.fnUntraced(function* (
  options: Options & { readonly value: Chosen },
) {
  const chosen = yield* Held.make("value", Values, [], options.value)
  const list = yield* listing({
    ...options,
    values: chosen.value,
    several: true,
    onChoose: (value) => chosen.askWith((now) => pressedAfter(now, value, true), "choose"),
  })

  return { ...list, value: chosen.value }
})

export const popup = Effect.fnUntraced(function* (listbox: Listbox) {
  const { choices, onChoose, onClose, several, values } = listbox
  const handles = yield* Effect.forEach(choices, () => Handle.make)
  const place = yield* Overlay.position(listbox.anchor)
  const current = yield* values.get
  const start = Option.getOrElse(
    Array.findFirstIndex(choices, ({ value }) => current.includes(value)),
    () => 0,
  )
  const typed = yield* typeahead(
    choices.map(({ label }) => label),
    (index) => focusAt(handles, index),
  )

  yield* Overlay.dismissable({ onDismiss: onClose, anchor: listbox.anchor })
  yield* Effect.forEach(Option.toArray(Array.get(handles, start)), Overlay.initialFocus)

  const keyed = (event: KeyboardEvent, choose: Action, index: number): Action => {
    if (event.key === "Tab") return onClose("key")
    if (choosing.has(event.key)) return [Events.cancel(event), choose]

    return Option.match(target(event.key, index, choices.length), {
      onNone: () => typed(event, index),
      onSome: (next) => [Events.cancel(event), focusAt(handles, next)],
    })
  }
  const options = Array.zip(choices, handles).map(([choice, handle], index) => {
    const taken = several ? onChoose(choice.value) : [onClose("choose"), onChoose(choice.value)]
    const choose: Action = isOff(choice) ? [] : taken

    return {
      ...choice,
      part: Part.make({
        ref: handle,
        role: "option",
        tabIndex: -1,
        "aria-selected": Reactive.map(values, (now) => now.includes(choice.value)),
        "aria-disabled": isOff(choice) ? true : null,
        onClick: choose,
        onKeydown: (event) => keyed(event, choose, index),
      }),
    }
  })

  return {
    part: Part.make({
      id: listbox.id,
      role: "listbox",
      "aria-label": listbox.label,
      "aria-multiselectable": several ? true : null,
      "data-state": "open",
      style: place,
    }),
    options,
    groups: groupsOf(options).map(({ label, choices: inside }) => ({
      label,
      options: inside,
      part:
        label === ""
          ? Part.make({ role: "none" })
          : Part.make({ role: "group", "aria-label": label }),
    })),
  }
})
