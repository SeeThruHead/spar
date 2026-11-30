# Recipes

## A timer

Timers are Effect schedules. Turn the stream into a reactive value in the component's Effect; it
stops when the component unmounts.

<<< packages/spar/test/events.test.ts#everySecond

## A websocket

Use `effect/socket`. Decode each message with a Schema, then either show it
(`Reactive.fromStream`) or turn it into store commands
(`Effect.forkScoped(Stream.runForEach(messages, store.commands.received))`). Reconnect with
`Stream.retry` and a schedule. Spar adds nothing here.

## Close something on Escape or an outside press

<<< apps/demo/src/mail/Thread.tsx#closedOnEscapeOrOutside

and stop presses inside from reaching the document: `<span onPointerdown={Events.stop([])}>`.
For a layer above the page use `View.portal` with `Overlay.dismissable`.

## A dialog with a form

Wrap the form component with the kit's `Dialog` and mount it while some UI state says so. The form
is mounted fresh each time the dialog opens.

<<< apps/sidebar/src/Sidebar.tsx#dialogs

## Work that must reach the server

Queue it on an outbox channel from the service that changes the store. The item is saved on the
device, sent with one idempotency key, and retried until it lands; the store is saved too, so a
reload loses nothing.

<<< apps/sidebar/src/BoardStore.ts#AgentStarts

Show `outbox.pending` and `outbox.dead` so the person can see what has not been sent.

## Tracing

Every component mount is a span named after its view and every store command is a span named
`<store key>/<action>`. Provide Effect's OTLP layer at the entry point:

<<< apps/sidebar/src/main.ts#telemetry

Post to your own origin and forward from the server, so the browser needs no cross-origin access to
the collector. `apps/demo/scripts/site.ts` forwards `/otlp` to `OTLP_ENDPOINT` when it is set and
drops traces otherwise.

## Testing a component with fixture layers

Mount the real component and provide test layers for its services.

<<< packages/spar/test/render.test.ts#failedLoadIsShown

## Styling with Pleat

Spar has no opinion about CSS: `class` and `style` take what any CSS tool gives. `@spar/pleat` is a
small optional helper for Pleat. It takes the app's own Pleat, so Spar does not depend on one:
`const { css, styleTag, layer } = make(Pleat)`, where `Pleat` is `import * as Pleat from
"@pleat/core"`. `css(...)` merges styles into a class and skips falsy ones, and `vars(...)` gives
variable bindings as a style:

<<< packages/pleat/test/pleat.test.tsx#Card

`@spar/ui-pleat` is the kit's look in Pleat, for an app's own elements with the kit's headless parts: a style
for each part, by component (`Popover.trigger`, `Popover.popup`), that answers to what the part says, and
the tokens with a light and a dark theme. Give `layer` to `App.mount`, and none of `@spar/ui`'s stylesheet:

<<< apps/stories/src/PleatStories.tsx#PleatStory

Pleat is a submodule, resolved from source by the condition `@pleat/source` in the bundler and in TypeScript's
`customConditions`.

On a server, `styleTag(rendered)` is the style element with only the rules that page uses; put it
first in the head. For a page sent as a stream, call `styleTag()` for every rule. In the browser,
provide `layer` to `App.mount` to insert themes and global rules before the first view.

## A long action

A handler's actions start in event order and may overlap if they wait on something. Keep handlers
short: a store command, a UI state change, a navigation. Put slow work in a task of the store
(`Store.task`), whose `mode` and `refuses` say what a repeat or another command does while it
runs, or on an outbox channel for what must reach the server. A click or a submit whose handler
is still running ignores a second press of the same element, so a double click on Export or Pay
runs the work once. A handler that finishes at once, such as a store command, counts every click,
and typing is never dropped.
