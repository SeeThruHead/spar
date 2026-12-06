import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import * as Headless from "../src/headless/index.ts"

const { Pagination } = Headless

export type Setup = {
  readonly disabled?: boolean
  readonly label?: ((page: number) => string) | null
}

const whereOf = (
  setup: Setup,
  page: number,
  onPage: (next: number) => Action,
): Headless.Pagination.At => ({ ...setup, page, pages: 12, start: 0, onPage })

export const Paging = (setup: Setup) =>
  Effect.fn("Paging")(
    function* () {
      const page = yield* UiState.make("page", Schema.Int, 3)

      return {
        page: UiState.value(page),
        at: Reactive.map(page, String),
        onPage: (next: number) => UiState.set(page, next),
      }
    },
    Effect.map(
      View.of(({ page, at, onPage }) => (
        <nav use={Pagination.nav("Pages")}>
          <button use={Pagination.first(whereOf(setup, page, onPage))}>First</button>
          <button use={Pagination.previous(whereOf(setup, page, onPage))}>Back</button>
          {Pagination.stepsOf(page, 12, { start: 0, siblings: 2, boundaries: 2 }).map((step) => (
            <button key={step.key} use={Pagination.to(step, whereOf(setup, page, onPage))}>
              {step.isGap ? "gap" : step.page}
            </button>
          ))}
          <button use={Pagination.next(whereOf(setup, page, onPage))}>On</button>
          <button use={Pagination.last(whereOf(setup, page, onPage))}>Last</button>
          <output aria-label="At">{at}</output>
        </nav>
      )),
    ),
  )
