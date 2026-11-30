import { Effect, Schema, Stream } from "effect"
import { Events, Props, View } from "spar"
import type { Action, Element, Reactive } from "spar"

const controls = "input, select, textarea, button"

const wrongIn = (form: HTMLElement): HTMLElement | null =>
  form.querySelector<HTMLElement>(
    `:is(${controls})[aria-invalid="true"], [aria-invalid="true"] :is(${controls})`,
  )

const focusWrong = (form: HTMLElement): Effect.Effect<void> =>
  Effect.sync(() => wrongIn(form)?.focus())

type Submitted = { readonly currentTarget: HTMLElement }

export const FormRoot = Effect.fn("FormRoot")(
  function* (props: {
    readonly label: string
    readonly busy: Reactive.Reactive<boolean>
    readonly onSubmit: Action
    readonly children: Element
  }) {
    const answered = props.busy.changes.pipe(
      Stream.filter((isBusy) => !isBusy),
      Stream.runHead,
    )
    const submitted = (event: Submitted): Action => {
      const form = event.currentTarget

      return [props.onSubmit, Effect.andThen(answered, focusWrong(form))]
    }

    return yield* Effect.succeed({ ...props, onSubmit: Events.prevent(submitted) })
  },
  Effect.map(
    View.of(({ label, onSubmit, children }) => (
      <form aria-label={label} noValidate={true} onSubmit={onSubmit}>
        {children}
      </form>
    )),
  ),
  Props.of({
    label: Schema.String,
    busy: Props.Reactive(Schema.Boolean),
    onSubmit: Props.Action,
    children: Props.Element,
  }),
)
