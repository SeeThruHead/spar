import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import type { Bounds } from "../src/days.ts"
import * as Headless from "../src/headless/index.ts"

export const Strip = (setup: {
  readonly initial?: string
  readonly initialPage?: string
  readonly count?: number
  readonly bounds?: Bounds
  readonly locale?: string
  readonly named?: boolean
}) =>
  Effect.fn("Strip")(
    function* () {
      const value = yield* UiState.make("picked", Schema.String, setup.initial ?? "")
      const mini = yield* Headless.MiniCalendar.make({
        value: { value, onAsk: (next) => UiState.set(value, next) },
        ...(setup.initialPage === undefined ? {} : { initialPage: setup.initialPage }),
        ...(setup.count === undefined ? {} : { count: setup.count }),
        ...(setup.bounds === undefined ? {} : { bounds: setup.bounds }),
        ...(setup.locale === undefined ? {} : { locale: setup.locale }),
        ...(setup.named === true ? { labels: { previous: "Earlier", next: "Later" } } : {}),
      })

      return mini
    },
    Effect.map(
      View.of((mini) => (
        <main>
          <button use={mini.previous}>‹</button>
          {mini.days.map((day) => (
            <button key={day.index} use={day.part}>
              <span>{day.month}</span> <span>{day.day}</span>
            </button>
          ))}
          <button use={mini.next}>›</button>
          <output aria-label="Picked">{mini.value}</output>
          <output aria-label="Page">{mini.page}</output>
        </main>
      )),
    ),
  )
