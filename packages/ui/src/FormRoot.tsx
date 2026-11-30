import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Element, Reactive } from "spar"
import * as Headless from "./headless/FormRoot.ts"

export const FormRoot = Effect.fn("FormRoot")(
  function* (props: {
    readonly label: string
    readonly busy: Reactive.Reactive<boolean>
    readonly onSubmit: Action
    readonly children: Element
  }) {
    return yield* Effect.succeed({ form: Headless.part(props), children: props.children })
  },
  Effect.map(View.of(({ form, children }) => <form use={form}>{children}</form>)),
  Props.of({
    label: Schema.String,
    busy: Props.Reactive(Schema.Boolean),
    onSubmit: Props.Action,
    children: Props.Element,
  }),
)
