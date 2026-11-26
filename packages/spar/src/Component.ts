import { Effect } from "effect"
import type { Context, Schema } from "effect"
import { drawingNow } from "./internal/drawing.ts"
import { fragment } from "./internal/element.ts"
import type { Element } from "./internal/element.ts"
import { drawn, placed } from "./internal/inspect.ts"
import * as Diagnostics from "./internal/said.ts"
import { component, inViewScope, noticed } from "./internal/viewParts.ts"
import { ViewScope, pathOf } from "./internal/viewScope.ts"
import type { Fields } from "./Props.ts"

const stepped = function* <Eff, A>(
  iterator: Generator<Eff, A, unknown>,
  context: Context.Context<never>,
  step: IteratorResult<Eff, A>,
): Generator<Eff, A, unknown> {
  if (step.done === true) return step.value

  const received = yield step.value

  return yield* stepped(
    iterator,
    context,
    drawingNow(context, () => iterator.next(received)),
  )
}

const inDrawing = <Eff, A>(iterator: Generator<Eff, A, unknown>, context: Context.Context<never>) =>
  stepped(
    iterator,
    context,
    drawingNow(context, () => iterator.next()),
  )

export const make = <const F extends Fields, Eff extends Effect.Effect<unknown, unknown, unknown>>(
  fields: F,
  body: (props: Schema.Struct<F>["Type"]) => Generator<Eff, Element, unknown>,
) => {
  const name = body.name === "" ? "Component" : body.name
  const at = Diagnostics.locationIn(new Error("where this component was made").stack, 1)
  const run = (props: Schema.Struct<F>["Type"]) =>
    Effect.flatMap(
      Effect.context(),
      Effect.fnUntraced(function* (context: Context.Context<never>) {
        return yield* inDrawing(body(props), context)
      }),
    )
  const mount = (props: Schema.Struct<F>["Type"]) =>
    Effect.withSpan(
      inViewScope(
        Effect.flatMap(noticed(name, at, run(props)), (element) =>
          ViewScope.use((mounted) =>
            Effect.sync(() => {
              const marked = drawn(name, fields, props, element)

              placed(() => pathOf(mounted), [])

              return marked
            }),
          ),
        ),
        name,
        at,
      ),
      name,
      { captureStackTrace: false, attributes: { "spar.kind": "view" } },
    )

  return component(
    Object.assign((props: Schema.Struct<F>["Type"]) => drawn(name, fields, props, fragment([])), {
      displayName: name,
      props: fields,
      at,
    }),
    mount,
  )
}
