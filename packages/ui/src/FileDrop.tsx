import { Array, Effect, Schema } from "effect"
import { Events, Props, UiState, View } from "spar"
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

export const FileDrop = Effect.fn("FileDrop")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly hint: string
    readonly accept: string
    readonly several: boolean
    readonly onFiles: (files: ReadonlyArray<File>) => Action
  }) {
    const over = yield* UiState.make("over", Schema.Boolean, false)
    const problem = yield* UiState.make("problem", Schema.String, "")
    const given = (files: ReadonlyArray<File>): Action => {
      const accepted = files.filter((file) => isAccepted(props.accept, file))
      const refused = files.filter((file) => !isAccepted(props.accept, file))
      const taken = props.several ? accepted : accepted.slice(0, 1)

      return [
        UiState.set(over, false),
        UiState.set(problem, problemOf(refused)),
        taken.length === 0 ? [] : props.onFiles(taken),
      ]
    }

    return {
      id: props.id,
      label: props.label,
      hint: props.hint,
      accept: props.accept,
      several: props.several,
      over: UiState.value(over),
      problem: UiState.value(problem),
      onOver: Events.prevent(UiState.set(over, true)),
      onLeave: UiState.set(over, false),
      onDrop: Events.prevent((event: DragEvent) => given(listOf(event.dataTransfer?.files))),
      onChoose: (event: { readonly currentTarget: { readonly files: FileList | null } }) =>
        given(listOf(event.currentTarget.files)),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field">
        <label
          class={{ "spar-drop": true, "spar-drop-over": props.over }}
          for={props.id}
          onDragover={props.onOver}
          onDragleave={props.onLeave}
          onDrop={props.onDrop}
        >
          <span>{props.label}</span>
          <span class="spar-hint">{props.hint}</span>
          <input
            id={props.id}
            type="file"
            accept={props.accept}
            multiple={props.several}
            aria-describedby={`${props.id}-problem`}
            onChange={props.onChoose}
          />
        </label>
        <p id={`${props.id}-problem`} class="spar-problem" role="alert">
          {props.problem}
        </p>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    hint: Schema.String,
    accept: Schema.String,
    several: Schema.Boolean,
    onFiles: Props.Callback(Schema.Array(Schema.instanceOf(File))),
  }),
)
