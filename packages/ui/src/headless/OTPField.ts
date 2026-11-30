import { Array, Effect, Schema } from "effect"
import { Events, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"

const allowed = { digits: /[0-9]/g, letters: /[a-zA-Z0-9]/g } as const

export type Kind = keyof typeof allowed

export const codeIn = (text: string, kind: Kind, length: number): string =>
  (text.match(allowed[kind]) ?? []).join("").slice(0, length)

const isHere = (focused: boolean, index: number, code: string, length: number): boolean =>
  focused && index === Math.min(code.length, length - 1)

export const make = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly name: string
  readonly length: number
  readonly kind: Kind
  readonly value: UiState.UiState<string>
  readonly onComplete: (code: string) => Action
}) {
  const { id, kind, length, value } = options
  const focused = yield* UiState.make("focused", Schema.Boolean, false)
  const both = yield* Reactive.zip(focused, value)
  const typed = (text: string): Action => {
    const code = codeIn(text, kind, length)

    return [
      text === code ? [] : UiState.set(value, text),
      UiState.set(value, code),
      code.length === length ? options.onComplete(code) : [],
    ]
  }

  return {
    label: Part.make({ for: id }),
    input: Part.forInput({
      id,
      name: options.name,
      type: "text",
      inputMode: kind === "digits" ? "numeric" : "text",
      autocomplete: "one-time-code",
      spellcheck: false,
      "aria-describedby": `${id}-count`,
      value,
      onInput: (event) => typed(event.currentTarget.value),
      onPaste: Events.prevent((event) => typed(event.clipboardData?.getData("text") ?? "")),
      onFocus: UiState.set(focused, true),
      onBlur: UiState.set(focused, false),
    }),
    slots: Array.makeBy(length, (index) => ({
      index,
      here: Reactive.map(both, ([isFocused, code]) => isHere(isFocused, index, code, length)),
      text: Reactive.map(value, (code) => code.charAt(index)),
    })),
    count: Part.make({ id: `${id}-count` }),
    counted: Reactive.map(value, (code) => `${code.length} of ${length} characters`),
  }
})
