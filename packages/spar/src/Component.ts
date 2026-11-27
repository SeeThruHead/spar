import { Effect } from "effect"
import type { Context, Schema, Scope } from "effect"
import { drawingIn, drawingNow } from "./internal/drawing.ts"
import { fragment, isElement } from "./internal/element.ts"
import type { Element } from "./internal/element.ts"
import { drawn, placed } from "./internal/inspect.ts"
import * as Diagnostics from "./internal/said.ts"
import { component, inViewScope, noticed } from "./internal/viewParts.ts"
import { ViewScope, pathOf } from "./internal/viewScope.ts"
import type { Fields } from "./Props.ts"
import type { Component, View } from "./View.ts"

type Given<F extends Fields> = Schema.Struct<F>["Type"]

type Yielded = Effect.Effect<unknown, unknown, unknown>

type Body<F extends Fields, Eff, A> = (props: Given<F>) => Generator<Eff, A, unknown>

type ErrorOf<Eff> = Eff extends Effect.Effect<infer _A, infer E, infer _R> ? E : never

type NeedsOf<Eff> = Eff extends Effect.Effect<infer _A, infer _E, infer R> ? R : never

type Outside<R> = Exclude<R, ViewScope | Scope.Scope>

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

const ran = <F extends Fields, Eff extends Yielded, A>(body: Body<F, Eff, A>, props: Given<F>) =>
  Effect.flatMap(
    Effect.context(),
    Effect.fnUntraced(function* (context: Context.Context<never>) {
      return yield* inDrawing(body(props), context)
    }),
  )

const drawnOrRan = <F extends Fields, Eff extends Yielded>(
  body: Body<F, Eff, Element> | View<Given<F>>,
  props: Given<F>,
) =>
  Effect.flatMap(
    Effect.context(),
    Effect.fnUntraced(function* (context: Context.Context<never>) {
      const made = drawingNow(context, () => body(props))
      if (isElement(made)) return made

      return yield* stepped(
        made,
        context,
        drawingNow(context, () => made.next()),
      )
    }),
  )

const pureOrEmpty = (made: unknown): Element => (isElement(made) ? made : fragment([]))

const shownWith =
  <F extends Fields, A extends object>(view: View<Given<F> & A>) =>
  (props: Given<F>, built: A) =>
    Effect.flatMap(Effect.context(), (context) =>
      drawingIn(context, () => view({ ...props, ...built })),
    )

const nameOf = (body: { readonly name: string }): string =>
  body.name === "" ? "Component" : body.name

const mounted = <F extends Fields, E, R>(
  name: string,
  at: string,
  fields: F,
  props: Given<F>,
  drawnBy: Effect.Effect<Element, E, R>,
) =>
  Effect.withSpan(
    inViewScope(
      Effect.flatMap(noticed(name, at, drawnBy), (element) =>
        ViewScope.use((scope) =>
          Effect.sync(() => {
            const marked = drawn(name, fields, props, element)

            placed(() => pathOf(scope), [])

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

export function make<const F extends Fields, Eff extends Yielded, const A extends object>(
  fields: F,
  build: Body<F, Eff, A>,
  view: View<Given<F> & A>,
): Component<Given<F>, ErrorOf<Eff>, Outside<NeedsOf<Eff>>, Given<F> & A>
export function make<const F extends Fields, Eff extends Yielded>(
  fields: F,
  body: Body<F, Eff, Element>,
): Component<Given<F>, ErrorOf<Eff>, Outside<NeedsOf<Eff>>, Given<F>>
export function make<const F extends Fields>(
  fields: F,
  view: View<Given<F>>,
): Component<Given<F>, never, never, Given<F>>
export function make<const F extends Fields, Eff extends Yielded>(
  fields: F,
  ...parts:
    | readonly [body: Body<F, Eff, Element> | View<Given<F>>]
    | readonly [build: Body<F, Eff, object>, view: View<Given<F> & object>]
): unknown {
  const name = nameOf(parts[0])
  const at = Diagnostics.locationIn(new Error("where this component was made").stack, 1)
  const declared = { displayName: name, props: fields, at }

  if (parts.length === 1) {
    const [body] = parts

    return component(
      Object.assign(
        (props: Given<F>) => drawn(name, fields, props, pureOrEmpty(body(props))),
        declared,
      ),
      (props: Given<F>) => mounted(name, at, fields, props, drawnOrRan(body, props)),
    )
  }

  const [build, view] = parts
  const shown = shownWith<F, object>(view)

  return component(
    Object.assign((props: Given<F> & object) => drawn(name, fields, props, view(props)), declared),
    (props: Given<F>) =>
      mounted(
        name,
        at,
        fields,
        props,
        Effect.flatMap(ran(build, props), (built) => shown(props, built)),
      ),
  )
}
