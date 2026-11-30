import { Duration, Effect, FiberHandle, Schema, pipe } from "effect"
import { Handle, Overlay, Props, UiState, View } from "spar"
import type { Action, Element, Handler } from "spar"

const Card = pipe(
  Effect.fn("PreviewPanel")(
    function* (props: {
      readonly content: Element
      readonly anchor: Handle.Handle
      readonly onEnter: Action
      readonly onLeave: Action
      readonly onClose: Action
    }) {
      const place = yield* Overlay.position(props.anchor)

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })

      return { ...props, place }
    },
    Effect.map(
      View.of((props) => (
        <div
          class="spar-popover"
          style={props.place}
          onPointerenter={props.onEnter}
          onPointerleave={props.onLeave}
        >
          {props.content}
        </div>
      )),
    ),
    Props.of({
      content: Props.Element,
      anchor: Props.Handle,
      onEnter: Props.Action,
      onLeave: Props.Action,
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const PreviewCard = Effect.fn("PreviewCard")(
  function* (props: {
    readonly text: string
    readonly href: string
    readonly content: Element
    readonly openAfter: Duration.Duration
    readonly closeAfter: Duration.Duration
    readonly onClick: Handler<HTMLElementEventMap["click"]>
  }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const anchor = yield* Handle.make
    const waiting = yield* FiberHandle.make<void>()
    const later = Effect.fnUntraced(function* (after: Duration.Duration, shown: boolean) {
      yield* Effect.sleep(after)
      yield* UiState.set(open, shown)
    })
    const soon = (after: Duration.Duration, shown: boolean): Action =>
      Effect.asVoid(FiberHandle.run(waiting, later(after, shown)))

    return {
      text: props.text,
      href: props.href,
      content: props.content,
      onClick: props.onClick,
      anchor,
      open: UiState.value(open),
      onEnter: soon(props.openAfter, true),
      onLeave: soon(props.closeAfter, false),
      onStay: FiberHandle.clear(waiting),
      onClose: [FiberHandle.clear(waiting), UiState.set(open, false)],
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <a
          ref={props.anchor}
          href={props.href}
          onClick={props.onClick}
          onPointerenter={props.onEnter}
          onPointerleave={props.onLeave}
          onFocus={props.onEnter}
          onBlur={props.onLeave}
        >
          {props.text}
        </a>
        {props.open ? (
          <Card
            content={props.content}
            anchor={props.anchor}
            onEnter={props.onStay}
            onLeave={props.onLeave}
            onClose={props.onClose}
          />
        ) : null}
      </span>
    )),
  ),
  Props.of({
    text: Schema.String,
    href: Schema.String,
    content: Props.Element,
    openAfter: Schema.Duration,
    closeAfter: Schema.Duration,
    onClick: Props.Handler("click"),
  }),
)
