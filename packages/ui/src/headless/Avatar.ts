import { Array, Effect, Schema } from "effect"
import { Part, UiState } from "spar"

const firstOf = (word: string): string => Array.fromIterable(word).slice(0, 1).join("")

export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter((word) => word !== "")
    .filter((_, index, words) => index === 0 || index === words.length - 1)
    .map((word) => firstOf(word).toUpperCase())
    .join("")

export type NamedBy = "root" | "image"

const rootOf = (name: string, namedBy: NamedBy): Part.Part =>
  namedBy === "root" ? Part.make({ role: "img", "aria-label": name }) : Part.make({})

export const make = Effect.fnUntraced(function* (options: {
  readonly name: string
  readonly namedBy?: NamedBy
}) {
  const failed = yield* UiState.make("failed", Schema.Boolean, false)

  return {
    failed: UiState.value(failed),
    initials: initialsOf(options.name),
    part: rootOf(options.name, options.namedBy ?? "root"),
    image: Part.make({ onError: UiState.set(failed, true) }),
  }
})
