import { Effect, Schema } from "effect"
import { Handle, Held, Overlay, Part, Props, Reactive } from "spar"
import type { Action } from "spar"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Opened = Schema.Struct({
  label: Schema.String,
  anchor: Props.Handle,
  onClose: Props.Callback(Held.Reason),
})

export type Opened = typeof Opened.Type

export type NamedBy = "trigger" | "label"

export type Shown<A> = {
  readonly placeholder?: string
  readonly format?: (value: A) => string
  readonly namedBy?: NamedBy
  readonly id?: string
  readonly clearLabel?: string
}

type Picking<A> = OpenOptions &
  Shown<A> & {
    readonly label: string
    readonly held: Held.Held<A>
    readonly empty: A
    readonly isEmpty: (value: A) => boolean
    readonly formatted: (value: A) => string
  }

const naming = (namedBy: NamedBy, label: Reactive.Reactive<string>) =>
  namedBy === "label" ? {} : { "aria-label": label }

export const picker = Effect.fnUntraced(function* <A>(options: Picking<A>) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)
  const format = options.format ?? options.formatted
  const empty = Reactive.map(options.held.value, options.isEmpty)
  const text = Reactive.map(options.held.value, (value) =>
    options.isEmpty(value) ? (options.placeholder ?? "") : format(value),
  )

  return {
    label: options.label,
    text,
    empty,
    open: held.value,
    anchor,
    onClose,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      ...(options.id === undefined ? {} : { id: options.id }),
      ...naming(
        options.namedBy ?? "trigger",
        Reactive.map(text, (now) => (now === "" ? options.label : `${options.label}: ${now}`)),
      ),
      "aria-haspopup": "dialog",
      "aria-expanded": held.value,
      "data-state": state,
      onClick: onToggle,
    }),
    clear: Part.make({
      type: "button",
      "aria-label": options.clearLabel ?? `Clear ${options.label}`,
      tabIndex: -1,
      hidden: empty,
      onClick: [options.held.ask(options.empty, "press"), Handle.focus(anchor)],
    }),
  }
})

export const popup = Effect.fnUntraced(function* (opener: Opened) {
  const place = yield* Overlay.position(opener.anchor)

  yield* Overlay.dismissable({ onDismiss: opener.onClose, anchor: opener.anchor })

  return Part.make({
    role: "dialog",
    "aria-label": opener.label,
    "data-state": "open",
    style: place,
  })
})

export const choosing = <A>(
  held: Held.Held<A>,
  onClose: (reason: Held.Reason) => Action,
): Held.Given<A> => ({
  value: held.value,
  onAsk: (next, reason) => [held.ask(next, reason), onClose("choose")],
})

export const spanFields = (
  name: string,
  value: Reactive.Reactive<{ readonly start: string; readonly end: string }>,
) => ({
  start: Part.forInput({
    type: "hidden",
    name: `${name}-start`,
    value: Reactive.map(value, ({ start }) => start),
  }),
  end: Part.forInput({
    type: "hidden",
    name: `${name}-end`,
    value: Reactive.map(value, ({ end }) => end),
  }),
})
