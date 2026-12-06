import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const Paged = Effect.fn("Paged")(
  function* () {
    const page = yield* UiState.make("page", Schema.String, "2026-03")
    const asked = yield* UiState.make("asked", Schema.String, "")
    const calendar = yield* Headless.Calendar.make({
      label: "Due",
      autoFocus: false,
      value: null,
      page: {
        value: page,
        onAsk: (next, reason) => [UiState.set(page, next), UiState.set(asked, `${next} ${reason}`)],
      },
    })
    const ranged = yield* Headless.RangeCalendar.make({
      label: "Stay",
      autoFocus: false,
      value: null,
      initialPage: "2027-01",
    })

    return {
      title: calendar.title,
      previous: calendar.previous,
      next: calendar.next,
      asked: UiState.value(asked),
      ranged: ranged.title,
      onJump: UiState.set(page, "2026-08"),
    }
  },
  Effect.map(
    View.of(({ title, previous, next, asked, ranged, onJump }) => (
      <main>
        <output aria-label="Title">{title}</output>
        <button use={previous}>Back</button>
        <button use={next}>On</button>
        <button onClick={onJump}>August</button>
        <output aria-label="Asked">{asked}</output>
        <output aria-label="Ranged">{ranged}</output>
      </main>
    )),
  ),
)
