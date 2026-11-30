import { Effect, Schema, pipe } from "effect"
import { Component, Reactive, UiState } from "spar"
import { Dialog } from "@spar/ui"

const Field = Component.make({ id: Schema.String }, function Field({ id }) {
  return <input id={id} aria-label="Field" />
})

export const Naming = Component.make(
  {},
  function* Naming() {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    return {
      onOpen: UiState.set(open, true),
      dialog: yield* pipe(
        open,
        Reactive.when(
          Dialog(
            { id: "naming", title: "Name" },
            Effect.sync(() => Field({ id: "naming-field" })),
          ),
          { onClose: UiState.set(open, false) },
        ),
      ),
    }
  },
  ({ onOpen, dialog }) => (
    <div>
      <button type="button" onClick={onOpen}>
        Name it
      </button>
      {dialog}
    </div>
  ),
)
