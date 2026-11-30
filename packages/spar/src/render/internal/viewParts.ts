import { Context, Duration, Effect, Scope } from "effect"
import type { Layer } from "effect"
import { TypeId, atOf, isComponent, isPlainView, nameOf } from "./component.ts"
import { drawingIn, writtenHere } from "./drawing.ts"
import { fragment } from "./element.ts"
import type { Element } from "./element.ts"
import type { Frame } from "./frame.ts"
import { drawn, drawnPlainly, placed } from "./inspect.ts"
import { knownOf } from "./known.ts"
import { placedIn } from "./placed.ts"
import { RowKey, ViewScope, labelled, pathOf } from "./viewScope.ts"
import type { Mounted } from "./viewScope.ts"
import * as Timeline from "../Timeline.ts"
import type { Component, Declared, Mountable, View } from "../View.ts"

type Anything = object | string | number | boolean | bigint | symbol | null | undefined

export function component<Props, E, R, ViewProps>(
  view: View<ViewProps> & Declared,
  mount: (props: Props) => Effect.Effect<Element, E, R | Scope.Scope>,
): Component<Props, E, R, ViewProps>
export function component(
  view: View<never> & Declared,
  mount: (props: Anything) => Effect.Effect<Element, Anything, Scope.Scope>,
): unknown {
  return Object.assign(
    (props: Anything) => placedIn(writtenHere(), view.displayName, Effect.orDie(mount(props))),
    { [TypeId]: TypeId, view, mount },
  )
}

export const viewOf = <Props, E, R, ViewProps>(
  mountable: Mountable<Props, E, R, ViewProps>,
): View<ViewProps> & Declared => {
  if (isComponent(mountable)) return mountable.view
  if (isPlainView(mountable)) return mountable

  return Object.assign(() => fragment([]), {
    displayName: nameOf(mountable),
    props: {},
    at: atOf(mountable),
  })
}

const placedOnce = <E, R>(
  mountable: { readonly name: string },
  name: string,
  props: unknown,
  made: Element | Effect.Effect<Element, E, R | Scope.Scope | ViewScope>,
): Effect.Effect<Element, E, R | Scope.Scope> => {
  if (!Effect.isEffect(made)) return Effect.succeed(drawnPlainly(mountable, name, props, made))

  return mountedEffect(name, props, made, atOf(mountable))
}

export const child = <Props, E = never, R = never, ViewProps = never>(
  mountable: Mountable<Props, E, R, ViewProps>,
  props: Props,
): Effect.Effect<Element, E, R | Scope.Scope> => {
  if (isComponent(mountable)) return mountable.mount(props)

  return Effect.flatMap(Effect.context(), (context) =>
    Effect.flatMap(
      drawingIn(context, () => mountable(props)),
      (made) => placedOnce(mountable, nameOf(mountable), props, made),
    ),
  )
}

export type Outside<Requirements> = Exclude<Exclude<Requirements, ViewScope>, Scope.Scope>

export type AtRoot<R> = Exclude<Outside<R>, Frame>

export function rooted<R, Rest, E>(
  layer: Layer.Layer<NoInfer<AtRoot<R>> | Rest, E>,
): Layer.Layer<Exclude<R, Frame> | Rest, E>
export function rooted(layer: unknown): unknown {
  return layer
}

export const inViewScope = <A, E, Requirements>(
  effect: Effect.Effect<A, E, Requirements>,
  name: string,
  at: string,
): Effect.Effect<A, E, Outside<Requirements> | Scope.Scope> =>
  Effect.flatMap(Effect.context<Scope.Scope>(), (context) => {
    const scope = Context.get(context, Scope.Scope)

    return effect.pipe(
      Effect.provideService(ViewScope, {
        parent: Context.getOrUndefined(context, ViewScope),
        label: labelled(name, Context.get(context, RowKey)),
        at,
        scope,
      }),
      Effect.provideService(RowKey, undefined),
      Effect.provideService(Scope.Scope, scope),
    )
  })

export const SlowAfter = Context.Reference<number>("spar/View/SlowAfter", {
  defaultValue: () => 16,
})

export const noticed = <A, E, R>(
  name: string,
  at: string,
  made: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R | ViewScope> =>
  Effect.flatMap(
    Effect.all([Effect.timed(made), Effect.service(ViewScope), Effect.service(SlowAfter)]),
    ([[took, value], mounted, slowAfter]) => {
      const millis = Math.round(Duration.toMillis(took))
      if (millis < slowAfter) return Effect.succeed(value)

      return Effect.as(
        Effect.andThen(
          Effect.annotateCurrentSpan("spar.waited_ms", millis),
          Timeline.note("waited", name, () => ({
            millis,
            code: "SPAR_COMPONENT_WAITED",
            in: pathOf(mounted).join(" > "),
            at,
          })),
        ),
        value,
      )
    },
  )

export const Uses = Context.Reference<ReadonlyArray<string>>("spar/Component/Uses", {
  defaultValue: () => [],
})

export const mountedAt = <E, R>(
  name: string,
  at: string,
  mark: (element: Element, mounted: Mounted) => Element,
  drawnBy: Effect.Effect<Element, E, R>,
): Effect.Effect<Element, E, Outside<R> | Scope.Scope> =>
  inViewScope(
    Effect.flatMap(Effect.service(Uses), (services) =>
      Effect.flatMap(noticed(name, at, Effect.provideService(drawnBy, Uses, [])), (element) =>
        ViewScope.use((scope) =>
          Effect.sync(() => {
            const marked = mark(element, scope)

            placed(() => pathOf(scope), [...services, ...(knownOf(scope).services ?? [])])

            return marked
          }),
        ),
      ),
    ),
    name,
    at,
  )

export const mountedEffect = <E, R>(
  name: string,
  props: unknown,
  built: Effect.Effect<Element, E, R>,
  at: string,
): Effect.Effect<Element, E, Outside<R> | Scope.Scope> =>
  mountedAt(
    name,
    at,
    (element, mounted) =>
      drawn(name, knownOf(mounted).fields, props, element, knownOf(mounted).built),
    built,
  )
