import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Props, Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import { ComboboxList, activeId, matching, steppedTo } from "./Combobox.tsx"
import { Ids } from "./ids.ts"
import type { Choice } from "./headless/Choice.ts"

const stepping: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const Autocomplete = Effect.fn("Autocomplete")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly suggestions: ReadonlyArray<string>
    readonly value: UiState.UiState<string>
  }) {
    const ids = yield* Ids
    const listId = yield* ids.next
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const active = yield* UiState.make("active", Schema.Int, -1)
    const input = yield* Handle.make
    const choices = props.suggestions.map((value) => ({ value, label: value }))
    const shown = Reactive.map(props.value, (typed) => matching(choices, typed))
    const seen = yield* Reactive.zip(shown, active)
    const listed = yield* Reactive.zip(open, shown)
    const closed = [UiState.set(open, false), UiState.set(active, -1)]
    const chose = (choice: Choice): Action => [
      UiState.set(props.value, choice.label),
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
        onNone: () => closed,
        onSome: (choice) => [Events.cancel(event), chose(choice)],
      })
    })

    return {
      label: props.label,
      name: props.name,
      value: props.value,
      choices,
      listId,
      input,
      shown,
      active: UiState.value(active),
      open: Reactive.map(listed, ([isOpen, all]) => isOpen && all.length > 0),
      chose,
      closed,
      onType: (event: { readonly currentTarget: { readonly value: string } }) => [
        UiState.set(props.value, event.currentTarget.value),
        UiState.set(open, true),
        UiState.set(active, -1),
      ],
      onKey: keyed,
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <input
          ref={props.input}
          name={props.name}
          type="text"
          role="combobox"
          class="spar-combobox"
          aria-label={props.label}
          aria-autocomplete="list"
          aria-controls={props.listId}
          aria-expanded={props.open}
          aria-activedescendant={activeId(props.listId, props.choices, props.shown[props.active])}
          autocomplete="off"
          value={props.value}
          onInput={props.onType}
          onKeydown={props.onKey}
        />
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
    suggestions: Schema.Array(Schema.String),
    value: Props.State(Schema.String),
  }),
)
