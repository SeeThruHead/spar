import { Events, Handle, Overlay, Props, Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, pipe, Schema } from "effect"
import { Ids } from "./ids.ts"
import { Choice } from "./headless/Choice.ts"
import { labelOf } from "./Listbox.tsx"
import { target } from "./roving.ts"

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

export const activeId = (
  listId: string,
  choices: ReadonlyArray<Choice>,
  active: Choice | undefined,
): string | null => (active === undefined ? null : idOf(listId, choices, active.value))

export const ComboboxList = pipe(
  Effect.fn("ComboboxList")(
    function* (props: {
      readonly id: string
      readonly label: string
      readonly choices: ReadonlyArray<Choice>
      readonly shown: Reactive.Reactive<ReadonlyArray<Choice>>
      readonly active: Reactive.Reactive<number>
      readonly anchor: Handle.Handle
      readonly onChoose: (given: Choice) => Action
      readonly onClose: Action
    }) {
      const place = yield* Overlay.position(props.anchor)

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })

      return {
        ...props,
        place,
        shown: UiState.value(props.shown),
        active: UiState.value(props.active),
      }
    },
    Effect.map(
      View.of((props) => (
        <ul
          id={props.id}
          role="listbox"
          class="spar-menu spar-listbox"
          aria-label={props.label}
          style={props.place}
        >
          {props.shown.map((choice) => (
            <li
              key={choice.value}
              id={idOf(props.id, props.choices, choice.value)}
              role="option"
              aria-selected={props.shown[props.active]?.value === choice.value}
              onClick={() => props.onChoose(choice)}
            >
              {choice.label}
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({
      id: Schema.String,
      label: Schema.String,
      choices: Schema.Array(Choice),
      shown: Props.Reactive(Schema.Array(Choice)),
      active: Props.Reactive(Schema.Int),
      anchor: Props.Handle,
      onChoose: Props.Callback(Choice),
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const Combobox = Effect.fn("Combobox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
  }) {
    const ids = yield* Ids
    const listId = yield* ids.next
    const first = yield* props.value.get
    const text = yield* UiState.make("text", Schema.String, labelOf(props.choices, first))
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const active = yield* UiState.make("active", Schema.Int, -1)
    const input = yield* Handle.make
    const shown = Reactive.map(text, (typed) => matching(props.choices, typed))
    const seen = yield* Reactive.zip(shown, active)
    const listed = yield* Reactive.zip(open, shown)
    const closed = [UiState.set(open, false), UiState.set(active, -1)]
    const chose = (choice: Choice) => [
      props.onChange(choice.value),
      UiState.set(text, choice.label),
      ...closed,
      Handle.focus(input),
    ]
    const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
      const [all, index] = yield* seen.get
      const isOpen = yield* open.get

      if (stepping.has(event.key)) {
        return [
          Events.cancel(event),
          UiState.set(open, true),
          UiState.set(active, steppedTo(event.key, isOpen ? index : -1, all.length)),
        ]
      }
      if (event.key === "Escape" && isOpen) return [Events.cancel(event), ...closed]
      if (event.key !== "Enter" || !isOpen) return []

      return Option.match(Array.get(all, index), {
        onNone: () => [],
        onSome: (choice) => [Events.cancel(event), ...chose(choice)],
      })
    })

    return {
      ...props,
      value: UiState.value(props.value),
      listId,
      text,
      input,
      shown,
      active: UiState.value(active),
      open: Reactive.map(listed, ([isOpen, all]) => isOpen && all.length > 0),
      chose,
      closed,
      onText: (typed: string) => [
        UiState.set(text, typed),
        UiState.set(open, true),
        UiState.set(active, 0),
      ],
      onKey: keyed,
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <input
          ref={props.input}
          type="text"
          role="combobox"
          class="spar-combobox"
          aria-label={props.label}
          aria-autocomplete="list"
          aria-controls={props.listId}
          aria-expanded={props.open}
          aria-activedescendant={activeId(props.listId, props.choices, props.shown[props.active])}
          autocomplete="off"
          value={props.text}
          onInput={(event) => props.onText(event.currentTarget.value)}
          onKeydown={props.onKey}
        />
        <input type="hidden" name={props.name} value={props.value} />
        {props.open ? (
          <ComboboxList
            id={props.listId}
            label={props.label}
            choices={props.choices}
            shown={View.live(props.shown)}
            active={View.live(props.active)}
            anchor={props.input}
            onChoose={props.chose}
            onClose={props.closed}
          />
        ) : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    choices: Schema.Array(Choice),
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
  }),
)
