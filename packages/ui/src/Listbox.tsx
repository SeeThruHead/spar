import { Events, Handle, Overlay, Props, UiState, View } from "spar"
import type { Action, Reactive } from "spar"
import { Array, Effect, Option, pipe, Schema } from "effect"
import { Ids } from "./ids.ts"
import { focusAt, target } from "./roving.ts"

export const Choice = Schema.Struct({ value: Schema.String, label: Schema.String })

export type Choice = typeof Choice.Type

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

const List = pipe(
  Effect.fn("ListboxList")(
    function* (props: {
      readonly id: string
      readonly label: string
      readonly choices: ReadonlyArray<Choice>
      readonly value: Reactive.Reactive<string>
      readonly anchor: Handle.Handle
      readonly onChange: (given: string) => Action
      readonly onClose: Action
    }) {
      const handles = yield* Effect.forEach(props.choices, () => Handle.make)
      const place = yield* Overlay.position(props.anchor)
      const current = yield* props.value.get
      const start = Option.getOrElse(
        Array.findFirstIndex(props.choices, (choice) => choice.value === current),
        () => 0,
      )

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })
      yield* Effect.forEach(Option.toArray(Array.get(handles, start)), Overlay.initialFocus)

      return {
        id: props.id,
        label: props.label,
        place,
        value: UiState.value(props.value),
        options: Array.zip(props.choices, handles).map(([choice, handle], index) => ({
          ...choice,
          handle,
          onChoose: [props.onChange(choice.value), props.onClose],
          onKey: (event: KeyboardEvent) => {
            if (event.key === "Tab") return props.onClose
            if (choosing.has(event.key)) {
              return [Events.cancel(event), props.onChange(choice.value), props.onClose]
            }

            return Option.match(moveTo(props.choices, event.key, index), {
              onNone: () => [],
              onSome: (next) => focusAt(handles, next),
            })
          },
        })),
      }
    },
    Effect.map(
      View.of(({ id, label, place, value, options }) => (
        <ul id={id} role="listbox" class="spar-menu spar-listbox" aria-label={label} style={place}>
          {options.map((option) => (
            <li
              key={option.value}
              ref={option.handle}
              role="option"
              tabIndex={-1}
              aria-selected={value === option.value}
              onClick={option.onChoose}
              onKeydown={option.onKey}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({
      id: Schema.String,
      label: Schema.String,
      choices: Schema.Array(Choice),
      value: Props.Reactive(Schema.String),
      anchor: Props.Handle,
      onChange: Props.Callback(Schema.String),
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

const opening: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const labelOf = (choices: ReadonlyArray<Choice>, value: string): string =>
  Option.match(
    Array.findFirst(choices, (choice) => choice.value === value),
    { onNone: () => "", onSome: (choice) => choice.label },
  )

export const Listbox = Effect.fn("Listbox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
  }) {
    const ids = yield* Ids
    const listId = yield* ids.next
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const trigger = yield* Handle.make

    return {
      ...props,
      value: UiState.value(props.value),
      listId,
      trigger,
      open: UiState.value(open),
      onToggle: UiState.update(open, (shown) => !shown),
      onClose: [UiState.set(open, false), Handle.focus(trigger)],
      onKey: (event: KeyboardEvent) =>
        opening.has(event.key) ? [Events.cancel(event), UiState.set(open, true)] : [],
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <button
          ref={props.trigger}
          type="button"
          role="combobox"
          class="spar-button spar-quiet spar-listbox-button"
          aria-label={props.label}
          aria-haspopup="listbox"
          aria-controls={props.listId}
          aria-expanded={props.open}
          onClick={props.onToggle}
          onKeydown={props.onKey}
        >
          {labelOf(props.choices, props.value)}
        </button>
        <input type="hidden" name={props.name} value={props.value} />
        {props.open ? (
          <List
            id={props.listId}
            label={props.label}
            choices={props.choices}
            value={View.live(props.value)}
            anchor={props.trigger}
            onChange={props.onChange}
            onClose={props.onClose}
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
