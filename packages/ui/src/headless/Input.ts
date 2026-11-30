import { Part, UiState } from "spar"
import { describedBy } from "./Field.ts"

export const input = (options: {
  readonly id: string
  readonly name: string
  readonly type: string
  readonly value: UiState.UiState<string>
  readonly placeholder: string
  readonly disabled: boolean
  readonly invalid: boolean
}): Part.InputPart =>
  Part.forInput({
    id: options.id,
    name: options.name,
    type: options.type,
    placeholder: options.placeholder,
    disabled: options.disabled,
    "aria-invalid": options.invalid,
    "aria-describedby": describedBy(options.id),
    value: options.value,
    onInput: (event) => UiState.set(options.value, event.currentTarget.value),
  })
