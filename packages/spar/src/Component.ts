import { Context, Effect, Predicate } from "effect"
import type { Schema, Scope } from "effect"
import { drawingIn, drawingNow } from "./internal/drawing.ts"
import { fragment } from "./internal/element.ts"
import type { Element } from "./internal/element.ts"
import { drawn, placed } from "./internal/inspect.ts"
import * as Diagnostics from "./internal/said.ts"
import { component, inViewScope, noticed } from "./internal/viewParts.ts"
import { ViewScope, pathOf } from "./internal/viewScope.ts"
import type { Fields } from "./Props.ts"
import type { Component, Declared, Mountable, View } from "./View.ts"
import { isComponent } from "./internal/component.ts"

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

const shownWith =
  <F extends Fields, A extends object>(view: View<Given<F> & A>) =>
  (props: Given<F>, built: A) =>
    Effect.flatMap(Effect.context(), (context) =>
      drawingIn(context, () => view({ ...props, ...built })),
    )

const nameOf = (body: { readonly name: string }): string =>
  body.name === "" ? "Component" : body.name

const mounted = <E, R>(
  name: string,
  at: string,
  mark: (element: Element) => Element,
  drawnBy: Effect.Effect<Element, E, R>,
) =>
  Effect.withSpan(
    inViewScope(
      Effect.flatMap(Effect.service(Uses), (services) =>
        Effect.flatMap(noticed(name, at, Effect.provideService(drawnBy, Uses, [])), (element) =>
          ViewScope.use((scope) =>
            Effect.sync(() => {
              const marked = mark(element)

              placed(() => pathOf(scope), services)

              return marked
            }),
          ),
        ),
      ),
      name,
      at,
    ),
    name,
    { captureStackTrace: false, attributes: { "spar.kind": "view" } },
  )

const Uses = Context.Reference<ReadonlyArray<string>>("spar/Component/Uses", {
  defaultValue: () => [],
})

export function uses<Props, E, R, ViewProps>(
  services: ReadonlyArray<string>,
  self: Component<Props, E, R, ViewProps>,
): Component<Props, E, R, ViewProps>
export function uses<F extends Fields>(services: ReadonlyArray<string>, self: Pure<F>): Pure<F>
export function uses<Props, E, R, ViewProps>(
  services: ReadonlyArray<string>,
  self: Mountable<Props, E, R, ViewProps>,
): Mountable<Props, E, R, ViewProps> {
  if (!isComponent(self)) return self

  return component(self.view, (props: Props) =>
    Effect.provideService(self.mount(props), Uses, services),
  )
}

export type Pure<F extends Fields> = View<Given<F>> & Declared & { readonly props: F }

const generatorFunction: unknown = Object.getPrototypeOf(stepped)

const isGenerator = <F extends Fields, Eff>(
  body: Body<F, Eff, Element> | View<Given<F>>,
): body is Body<F, Eff, Element> => Object.getPrototypeOf(body) === generatorFunction

export function make<const F extends Fields, Eff extends Yielded, const A extends object>(
  fields: F,
  build: Body<F, Eff, A>,
  view: View<Given<F> & A>,
): Component<Given<F>, ErrorOf<Eff>, Outside<NeedsOf<Eff>>, Given<F> & A>
export function make<const F extends Fields, Eff extends Yielded>(
  fields: F,
  body: Body<F, Eff, Element>,
): Component<Given<F>, ErrorOf<Eff>, Outside<NeedsOf<Eff>>, Given<F>>
export function make<const F extends Fields>(fields: F, view: View<Given<F>>): Pure<F>
export function make<const F extends Fields, Eff extends Yielded>(
  fields: F,
  ...parts:
    | readonly [body: Body<F, Eff, Element> | View<Given<F>>]
    | readonly [build: Body<F, Eff, object>, view: View<Given<F> & object>]
): unknown {
  const name = nameOf(parts[0])
  const at = Diagnostics.locationIn(new Error("where this component was made").stack, 1)
  const declared = { displayName: name, props: fields, at }

  if (parts.length === 1) return alone(fields, parts[0], declared)

  const [build, view] = parts
  const shown = shownWith<F, object>(view)
  const own = isDeclared(view)
    ? view
    : Object.assign((props: Given<F> & object) => drawn(name, fields, props, view(props)), declared)
  const mark = (props: Given<F>) => (element: Element) =>
    isDeclared(view) ? element : drawn(name, fields, props, element)

  return component(own, (props: Given<F>) =>
    mounted(
      name,
      at,
      mark(props),
      Effect.flatMap(ran(build, props), (built) => shown(props, built)),
    ),
  )
}

const isDeclared = <P>(view: View<P>): view is View<P> & Declared =>
  Predicate.hasProperty(view, "displayName")

const alone = <F extends Fields, Eff extends Yielded>(
  fields: F,
  body: Body<F, Eff, Element> | View<Given<F>>,
  declared: Declared,
) => {
  const { displayName: name, at } = declared
  if (!isGenerator(body)) {
    return Object.assign((props: Given<F>) => drawn(name, fields, props, body(props)), declared)
  }

  return component(
    Object.assign((props: Given<F>) => drawn(name, fields, props, fragment([])), declared),
    (props: Given<F>) =>
      mounted(name, at, (element) => drawn(name, fields, props, element), ran(body, props)),
  )
}
