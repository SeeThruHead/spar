import { Array, Effect } from "effect"
import { Part } from "spar"
import type { Action, Reactive } from "spar"
import { rover } from "./rover.ts"

type Tool = {
  readonly id: string
  readonly pressed: Reactive.Reactive<boolean> | null
  readonly onPress: Action
}

export const make = Effect.fnUntraced(function* <A extends Tool>(options: {
  readonly label: string
  readonly groups: Array.NonEmptyReadonlyArray<Array.NonEmptyReadonlyArray<A>>
}) {
  const tools = Array.flatten(options.groups)
  const stops = yield* rover(Array.map(tools, ({ id }) => id))
  const made = Array.zip(tools, stops).map(([tool, stop]) => ({
    ...tool,
    part: Part.make({
      ...stop,
      type: "button",
      "aria-pressed": tool.pressed,
      onClick: tool.onPress,
    }),
  }))

  return {
    bar: Part.make({ role: "toolbar", "aria-label": options.label }),
    groups: options.groups.map((group) => ({
      id: group[0].id,
      tools: made.filter((tool) => group.some(({ id }) => id === tool.id)),
    })),
  }
})
