import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export type Setup = {
  readonly drag?: boolean
  readonly click?: boolean
  readonly keyboard?: boolean
  readonly disabled?: boolean
  readonly quiet?: boolean
}

export const Drop = (setup: Setup) =>
  Effect.fn("Drop")(
    function* () {
      const given = yield* UiState.make("given", Schema.String, "")
      const refused = yield* UiState.make("refused", Schema.String, "")
      const parts = yield* Headless.FileDrop.make({
        ...setup,
        id: "docs",
        accept: "image/*",
        several: true,
        maxSize: 4,
        maxFiles: 2,
        onFiles: (files) => UiState.set(given, files.map(({ name }) => name).join(" ")),
        ...(setup.quiet === true
          ? {}
          : {
              onReject: (rejections: ReadonlyArray<Headless.FileDrop.Rejection>) =>
                UiState.set(
                  refused,
                  rejections
                    .map(({ file, reasons }) => `${file.name}:${reasons.join("+")}`)
                    .join(" "),
                ),
            }),
      })

      return { ...parts, given, refused }
    },
    Effect.map(
      View.of((props) => (
        <main>
          <label use={props.zone}>
            Docs
            <input use={props.input} />
          </label>
          <output aria-label="Drag">{props.drag}</output>
          <output aria-label="Given">{props.given}</output>
          <output aria-label="Refused">{props.refused}</output>
          <output aria-label="Problem">{props.problem}</output>
        </main>
      )),
    ),
  )
