import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Action } from "spar"
import * as Headless from "./headless/OTPField.ts"

export const OTPField = Effect.fn("OTPField")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly name: string
    readonly length: number
    readonly kind: Headless.Kind
    readonly value: UiState.UiState<string>
    readonly onComplete: (code: string) => Action
  }) {
    return { text: props.label, parts: yield* Headless.make(props) }
  },
  Effect.map(
    View.of(({ text, parts }) => (
      <div class="spar-field">
        <label use={parts.label}>{text}</label>
        <span class="spar-otp">
          <input use={parts.input} />
          <span class="spar-otp-slots" aria-hidden="true">
            {parts.slots.map((slot) => (
              <span key={slot.index} class={{ "spar-otp-slot": true, "spar-otp-here": slot.here }}>
                {slot.text}
              </span>
            ))}
          </span>
        </span>
        <p use={parts.count} class="spar-hint">
          {parts.counted}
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
