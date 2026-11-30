import { Effect, pipe, Schema, SubscriptionRef } from "effect"
import { Events, Form, Reactive, UiState } from "spar"
import { AlertDialog, Slider } from "../src/index.ts"

export const Deleting = Effect.fn("Deleting")(
  function* () {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const done = yield* SubscriptionRef.make("kept")

    return {
      done: Reactive.fromRef(done),
      onOpen: UiState.set(open, true),
      dialog: yield* pipe(
        open,
        Reactive.when(AlertDialog, {
          id: "delete",
          title: "Delete the project?",
          text: "This cannot be undone.",
          confirm: "Delete",
          cancel: "Keep it",
          onConfirm: [UiState.set(open, false), SubscriptionRef.set(done, "deleted")],
          onCancel: UiState.set(open, false),
        }),
      ),
    }
  },
  Effect.map((props) => (
    <main>
      <button onClick={props.onOpen}>Delete project</button>
      <output aria-label="Project">{props.done}</output>
      {props.dialog}
    </main>
  )),
)

const Volume = Schema.Struct({
  volume: Schema.String.check(
    Schema.makeFilter((volume) => Number(volume) <= 80 || "That is too loud"),
  ),
})

export const Sound = Effect.fn("Sound")(
  function* () {
    const form = yield* Form.make(Volume, { volume: "30" })
    const saved = yield* SubscriptionRef.make("nothing")

    return {
      volume: form.field("volume"),
      saved: Reactive.fromRef(saved),
      onSubmit: form.submit(({ volume }) => SubscriptionRef.set(saved, volume)),
    }
  },
  Effect.map((props) => (
    <form aria-label="Sound" onSubmit={Events.prevent(props.onSubmit)}>
      <Slider id="volume" label="Volume" min={0} max={100} step={5} field={props.volume} />
      <button type="submit">Save</button>
      <output aria-label="Saved">{props.saved}</output>
    </form>
  )),
)
