import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "./roving.ts"

export const Tool = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  pressed: Schema.NullOr(Props.Reactive(Schema.Boolean)),
  onPress: Props.Action,
})

export type Tool = typeof Tool.Type

type Group = Array.NonEmptyReadonlyArray<Tool>

export const Toolbar = Effect.fn("Toolbar")(
  function* (props: {
    readonly label: string
    readonly groups: Array.NonEmptyReadonlyArray<Group>
  }) {
    const tools = Array.flatten(props.groups)
    const at = yield* UiState.make("at", Schema.String, tools[0].id)
    const handles = yield* Effect.forEach(tools, () => Handle.make)
    const target = yield* along
    const go = (event: KeyboardEvent, index: number): Action =>
      Option.toArray(target(event.key, index, tools.length)).map((next) => [
        Events.cancel(event),
        focusAt(handles, next),
      ])
    const made = Array.zip(tools, handles).map(([tool, handle], index) => ({
      ...tool,
      handle,
      onFocus: UiState.set(at, tool.id),
      onKey: (event: KeyboardEvent) => go(event, index),
    }))

    return {
      label: props.label,
      at: UiState.value(at),
      groups: props.groups.map((group) => ({
        id: group[0].id,
        tools: made.filter((tool) => group.some(({ id }) => id === tool.id)),
      })),
    }
  },
  Effect.map(
    View.of(({ label, at, groups }) => (
      <div class="spar-toolbar" role="toolbar" aria-label={label}>
        {groups.map((group) => (
          <div key={group.id} class="spar-toolbar-group">
            {group.tools.map((tool) => (
              <button
                key={tool.id}
                ref={tool.handle}
                type="button"
                class="spar-toggle"
                aria-pressed={tool.pressed}
                tabIndex={at === tool.id ? 0 : -1}
                onClick={tool.onPress}
                onFocus={tool.onFocus}
                onKeydown={tool.onKey}
              >
                {tool.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    groups: Schema.NonEmptyArray(Schema.NonEmptyArray(Tool)),
  }),
)
