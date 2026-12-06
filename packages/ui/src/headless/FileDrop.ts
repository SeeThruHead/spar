import { Array, Effect, Schema } from "effect"
import { Events, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"

type Kind = { readonly name: string; readonly type: string }

const matches = (file: Kind, wanted: string): boolean => {
  if (wanted.startsWith(".")) return file.name.toLowerCase().endsWith(wanted)
  if (wanted.endsWith("/*")) return file.type.startsWith(wanted.slice(0, -1))

  return file.type === wanted
}

const wantedOf = (accept: string): ReadonlyArray<string> =>
  accept
    .split(",")
    .map((each) => each.trim().toLowerCase())
    .filter((each) => each !== "")

export const isAccepted = (accept: string, file: Kind): boolean => {
  const wanted = wantedOf(accept)

  return wanted.length === 0 || wanted.some((each) => matches(file, each))
}

export type Reason = "type" | "size" | "count"

export type Rejection = { readonly file: File; readonly reasons: ReadonlyArray<Reason> }

export type Rules = {
  readonly accept: string
  readonly several: boolean
  readonly maxSize?: number
  readonly maxFiles?: number
}

const isTooMany = (rules: Rules, count: number): boolean =>
  rules.maxFiles !== undefined && count > rules.maxFiles

const reasonsOf = (rules: Rules, file: File, tooMany: boolean): ReadonlyArray<Reason> => [
  ...(isAccepted(rules.accept, file) ? [] : ["type" as const]),
  ...(rules.maxSize !== undefined && file.size > rules.maxSize ? ["size" as const] : []),
  ...(tooMany ? ["count" as const] : []),
]

export type Judged = {
  readonly taken: ReadonlyArray<File>
  readonly refused: ReadonlyArray<Rejection>
}

export const judged = (rules: Rules, files: ReadonlyArray<File>): Judged => {
  const tooMany = isTooMany(rules, files.length)
  const all = files.map((file) => ({ file, reasons: reasonsOf(rules, file, tooMany) }))
  const accepted = all.filter(({ reasons }) => reasons.length === 0).map(({ file }) => file)

  return {
    taken: rules.several ? accepted : accepted.slice(0, 1),
    refused: all.filter(({ reasons }) => reasons.length > 0),
  }
}

export type Dragged = { readonly kind: string; readonly type: string }

const mightBe = (accept: string, item: Dragged): boolean => {
  const wanted = wantedOf(accept)
  if (item.type === "") return true
  if (wanted.some((each) => each.startsWith("."))) return true

  return isAccepted(accept, { name: "", type: item.type })
}

export type Drag = "idle" | "accept" | "reject"

export const dragOf = (rules: Rules, items: ReadonlyArray<Dragged>): Drag => {
  const files = items.filter(({ kind }) => kind === "file")
  if (isTooMany(rules, files.length)) return "reject"

  return files.every((item) => mightBe(rules.accept, item)) ? "accept" : "reject"
}

const listOf = (files: FileList | null | undefined): ReadonlyArray<File> =>
  Array.fromIterable(files ?? [])

const draggedOf = (items: DataTransferItemList | null | undefined): ReadonlyArray<Dragged> =>
  Array.fromIterable(items ?? []).map(({ kind, type }) => ({ kind, type }))

const problemOf = (refused: ReadonlyArray<Rejection>): string =>
  refused.length === 0 ? "" : `Not accepted: ${refused.map(({ file }) => file.name).join(", ")}`

export const make = Effect.fnUntraced(function* (
  options: Rules & {
    readonly id: string
    readonly onFiles: (files: ReadonlyArray<File>) => Action
    readonly onReject?: (refused: ReadonlyArray<Rejection>) => Action
    readonly drag?: boolean
    readonly click?: boolean
    readonly keyboard?: boolean
    readonly disabled?: boolean
  },
) {
  const drag = yield* UiState.make("drag", Schema.Literals(["idle", "accept", "reject"]), "idle")
  const problem = yield* UiState.make("problem", Schema.String, "")
  const isOff = options.disabled === true
  const drags = !isOff && options.drag !== false
  const clicks = !isOff && options.click !== false
  const given = (files: ReadonlyArray<File>): Action => {
    const { taken, refused } = judged(options, files)

    return [
      UiState.set(drag, "idle"),
      UiState.set(problem, problemOf(refused)),
      taken.length === 0 ? [] : options.onFiles(taken),
      refused.length === 0 ? [] : (options.onReject?.(refused) ?? []),
    ]
  }
  const dragged = (event: DragEvent): Action =>
    UiState.set(drag, dragOf(options, draggedOf(event.dataTransfer?.items)))

  return {
    over: Reactive.map(drag, (now) => now !== "idle"),
    drag: UiState.value(drag),
    zone: Part.make({
      for: options.id,
      "data-over": Reactive.map(drag, (now) => (now === "idle" ? null : "")),
      "data-accept": Reactive.map(drag, (now) => (now === "accept" ? "" : null)),
      "data-reject": Reactive.map(drag, (now) => (now === "reject" ? "" : null)),
      "data-disabled": isOff ? "" : null,
      onClick: clicks ? [] : Events.cancel,
      onDragover: drags ? Events.prevent(dragged) : [],
      onDragleave: UiState.set(drag, "idle"),
      onDrop: Events.prevent((event) => (drags ? given(listOf(event.dataTransfer?.files)) : [])),
    }),
    input: Part.forInput({
      id: options.id,
      type: "file",
      accept: options.accept,
      multiple: options.several,
      disabled: isOff,
      tabIndex: options.keyboard === false ? -1 : 0,
      "aria-describedby": `${options.id}-problem`,
      onChange: (event) => given(listOf(event.currentTarget.files)),
    }),
    problem: UiState.value(problem),
  }
})
