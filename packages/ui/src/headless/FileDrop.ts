import { Array, Effect, Schema } from "effect"
import { Events, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"

type Kind = { readonly name: string; readonly type: string }

const matches = (file: Kind, wanted: string): boolean => {
  if (wanted.startsWith(".")) return file.name.toLowerCase().endsWith(wanted)
  if (wanted.endsWith("/*")) return file.type.startsWith(wanted.slice(0, -1))

  return file.type === wanted
}

export const isAccepted = (accept: string, file: Kind): boolean => {
  const wanted = accept
    .split(",")
    .map((each) => each.trim().toLowerCase())
    .filter((each) => each !== "")

  return wanted.length === 0 || wanted.some((each) => matches(file, each))
}

const listOf = (files: FileList | null | undefined): ReadonlyArray<File> =>
  Array.fromIterable(files ?? [])

const problemOf = (refused: ReadonlyArray<File>): string =>
  refused.length === 0 ? "" : `Not accepted: ${refused.map((file) => file.name).join(", ")}`

export const make = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly accept: string
  readonly several: boolean
  readonly onFiles: (files: ReadonlyArray<File>) => Action
}) {
  const over = yield* UiState.make("over", Schema.Boolean, false)
  const problem = yield* UiState.make("problem", Schema.String, "")
  const given = (files: ReadonlyArray<File>): Action => {
    const accepted = files.filter((file) => isAccepted(options.accept, file))
    const refused = files.filter((file) => !isAccepted(options.accept, file))
    const taken = options.several ? accepted : accepted.slice(0, 1)

    return [
      UiState.set(over, false),
      UiState.set(problem, problemOf(refused)),
      taken.length === 0 ? [] : options.onFiles(taken),
    ]
  }

  return {
    over: UiState.value(over),
    zone: Part.make({
      for: options.id,
      "data-over": Reactive.map(over, (is) => (is ? "" : null)),
      onDragover: Events.prevent(UiState.set(over, true)),
      onDragleave: UiState.set(over, false),
      onDrop: Events.prevent((event) => given(listOf(event.dataTransfer?.files))),
    }),
    input: Part.forInput({
      id: options.id,
      type: "file",
      accept: options.accept,
      multiple: options.several,
      "aria-describedby": `${options.id}-problem`,
      onChange: (event) => given(listOf(event.currentTarget.files)),
    }),
    problem: UiState.value(problem),
  }
})
