import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Props, View } from "spar"
import * as Headless from "./headless/Toolbar.ts"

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
    return yield* Headless.make(props)
  },
  Effect.map(
    View.of(({ bar, groups }) => (
      <div use={bar} class="spar-toolbar">
        {groups.map((group) => (
          <div key={group.id} class="spar-toolbar-group">
            {group.tools.map((tool) => (
              <button key={tool.id} use={tool.part} class="spar-toggle">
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
