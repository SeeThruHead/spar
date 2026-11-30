import { Effect, Stream } from "effect"
import { Events, Part } from "spar"
import type { Action, Reactive } from "spar"

const controls = "input, select, textarea, button"

const wrongIn = (form: HTMLElement): HTMLElement | null =>
  form.querySelector<HTMLElement>(
    `:is(${controls})[aria-invalid="true"], [aria-invalid="true"] :is(${controls})`,
  )

const focusWrong = (form: HTMLElement): Effect.Effect<void> =>
  Effect.sync(() => wrongIn(form)?.focus())

type Submitted = { readonly currentTarget: HTMLElement }

export const part = (options: {
  readonly label: string
  readonly busy: Reactive.Reactive<boolean>
  readonly onSubmit: Action
}): Part.Part => {
  const answered = options.busy.changes.pipe(
    Stream.filter((isBusy) => !isBusy),
    Stream.runHead,
  )
  const submitted = (event: Submitted): Action => {
    const form = event.currentTarget

    return [options.onSubmit, Effect.andThen(answered, focusWrong(form))]
  }

  return Part.make({
    "aria-label": options.label,
    noValidate: true,
    onSubmit: Events.prevent(submitted),
  })
}
