import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive } from "spar"
import type { Action } from "spar"
import { isShown, nextOf, previousOf, shiftOf, snapped, snapsOf } from "../carouseling.ts"
import type { Track } from "../carouseling.ts"
import { Direction, facing, focusAt, target } from "../roving.ts"

export type Orientation = "horizontal" | "vertical"

const forward: Readonly<Record<Orientation, string>> = {
  horizontal: "ArrowRight",
  vertical: "ArrowDown",
}

const backward: Readonly<Record<Orientation, string>> = {
  horizontal: "ArrowLeft",
  vertical: "ArrowUp",
}

const control = (able: Reactive.Reactive<boolean>) => ({
  type: "button",
  "aria-disabled": Reactive.map(able, (is) => !is),
  "data-inactive": Reactive.map(able, (is) => (is ? null : "")),
  tabIndex: Reactive.map(able, (is) => (is ? 0 : -1)),
})

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly count: number
  readonly index: Held.Given<number> | null
  readonly loop?: boolean
  readonly orientation?: Orientation
  readonly slidesToScroll?: number
  readonly withKeyboardEvents?: boolean
}) {
  const orientation = options.orientation ?? "horizontal"
  const vertical = orientation === "vertical"
  const track: Track = {
    count: options.count,
    step: Math.max(1, options.slidesToScroll ?? 1),
    loop: options.loop === true,
  }
  const held = yield* Held.make("index", Schema.Int, 0, options.index)
  const index = Reactive.map(held.value, (now) => snapped(now, track))
  const direction = yield* Direction
  const snaps = snapsOf(track)
  const handles = yield* Effect.forEach(snaps, () => Handle.make)
  const toward = (move: typeof nextOf, reason: Held.Reason): Action =>
    Effect.map(index.get, (now) =>
      Option.match(move(now, track), { onNone: () => [], onSome: (to) => held.ask(to, reason) }),
    )
  const stepped = (key: string): Option.Option<typeof nextOf> => {
    if (key === forward[orientation]) return Option.some(nextOf)

    return key === backward[orientation] ? Option.some(previousOf) : Option.none()
  }
  const keyed = (event: KeyboardEvent): Action =>
    Option.match(stepped(vertical ? event.key : facing(direction, event.key)), {
      onNone: () => [],
      onSome: (move) => [Events.cancel(event), toward(move, "key")],
    })
  const indicatorKeyed =
    (position: number) =>
    (event: KeyboardEvent): Action =>
      Option.match(
        target(vertical ? event.key : facing(direction, event.key), position, snaps.length),
        {
          onNone: () => [],
          onSome: (to) => [
            Events.cancel(event),
            held.ask(Array.getUnsafe(snaps, to), "key"),
            focusAt(handles, to),
          ],
        },
      )
  const can = (move: typeof nextOf) => Reactive.map(index, (now) => Option.isSome(move(now, track)))
  const canPrevious = can(previousOf)
  const canNext = can(nextOf)

  return {
    index,
    root: Part.make({
      role: "region",
      "aria-roledescription": "carousel",
      "aria-label": options.label,
      ...(options.withKeyboardEvents === false ? {} : { onKeydown: keyed }),
    }),
    container: Part.make({
      "aria-live": "polite",
      style: { transform: Reactive.map(index, (now) => shiftOf(now, vertical)) },
    }),
    slides: Array.range(0, Math.max(options.count - 1, 0)).map((slide) => ({
      slide,
      part: Part.make({
        role: "group",
        "aria-roledescription": "slide",
        "aria-label": `${slide + 1} of ${options.count}`,
        "aria-hidden": Reactive.map(index, (now) => (isShown(slide, now, track) ? null : true)),
      }),
    })),
    canPrevious,
    canNext,
    previous: Part.make({
      ...control(canPrevious),
      "aria-label": "Previous slide",
      onClick: toward(previousOf, "press"),
    }),
    next: Part.make({
      ...control(canNext),
      "aria-label": "Next slide",
      onClick: toward(nextOf, "press"),
    }),
    indicatorList: Part.make({ role: "tablist", "aria-label": `${options.label} slides` }),
    indicators: Array.zip(snaps, handles).map(([snap, handle], position) => ({
      snap,
      part: Part.make({
        ref: handle,
        role: "tab",
        type: "button",
        "aria-label": `Go to slide ${position + 1}`,
        "aria-selected": Reactive.map(index, (now) => now === snap),
        tabIndex: Reactive.map(index, (now) => (now === snap ? 0 : -1)),
        onClick: held.ask(snap, "choose"),
        onKeydown: Events.stop(indicatorKeyed(position)),
      }),
    })),
  }
})
