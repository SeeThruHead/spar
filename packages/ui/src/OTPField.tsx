import { Array, Effect, Schema } from "effect"
import { Events, Props, UiState, View } from "spar"
import type { Action } from "spar"

const allowed = { digits: /[0-9]/g, letters: /[a-zA-Z0-9]/g } as const

type Kind = keyof typeof allowed

export const codeIn = (text: string, kind: Kind, length: number): string =>
  (text.match(allowed[kind]) ?? []).join("").slice(0, length)

const isHere = (focused: boolean, index: number, code: string, length: number): boolean =>
  focused && index === Math.min(code.length, length - 1)

export const OTPField = Effect.fn("OTPField")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly name: string
    readonly length: number
    readonly kind: Kind
    readonly value: UiState.UiState<string>
    readonly onComplete: (code: string) => Action
  }) {
    const focused = yield* UiState.make("focused", Schema.Boolean, false)
    const typed = (text: string): Action => {
      const code = codeIn(text, props.kind, props.length)

      return [
        text === code ? [] : UiState.set(props.value, text),
        UiState.set(props.value, code),
        code.length === props.length ? props.onComplete(code) : [],
      ]
    }

    return {
      ...props,
      code: UiState.value(props.value),
      focused: UiState.value(focused),
      slots: Array.makeBy(props.length, (index) => ({ index })),
      onType: (event: { readonly currentTarget: { readonly value: string } }) =>
        typed(event.currentTarget.value),
      onPaste: Events.prevent((event: ClipboardEvent) =>
        typed(event.clipboardData?.getData("text") ?? ""),
      ),
      onFocus: UiState.set(focused, true),
      onBlur: UiState.set(focused, false),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field">
        <label for={props.id}>{props.label}</label>
        <span class="spar-otp">
          <input
            id={props.id}
            name={props.name}
            type="text"
            inputMode={props.kind === "digits" ? "numeric" : "text"}
            autocomplete="one-time-code"
            spellcheck={false}
            aria-describedby={`${props.id}-count`}
            value={props.value}
            onInput={props.onType}
            onPaste={props.onPaste}
            onFocus={props.onFocus}
            onBlur={props.onBlur}
          />
          <span class="spar-otp-slots" aria-hidden="true">
            {props.slots.map((slot) => (
              <span
                key={slot.index}
                class={{
                  "spar-otp-slot": true,
                  "spar-otp-here": isHere(props.focused, slot.index, props.code, props.length),
                }}
              >
                {props.code.charAt(slot.index)}
              </span>
            ))}
          </span>
        </span>
        <p id={`${props.id}-count`} class="spar-hint">
          {`${props.code.length} of ${props.length} characters`}
        </p>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    name: Schema.String,
    length: Schema.Int,
    kind: Schema.Literals(["digits", "letters"]),
    value: Props.State(Schema.String),
    onComplete: Props.Callback(Schema.String),
  }),
)
