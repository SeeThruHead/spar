import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Pagination.ts"

export const Pagination = Props.view({
  label: Schema.String,
  page: Schema.Int,
  pages: Schema.Int,
  onPage: Props.Callback(Schema.Int),
})(({ label, page, pages, onPage }) => (
  <nav use={Headless.nav(label)} class="spar-pagination">
    <ol>
      <li>
        <button use={Headless.previous({ page, pages, onPage })} class="spar-button spar-quiet">
          Previous
        </button>
      </li>
      {Headless.stepsOf(page, pages).map((step) => (
        <li key={step.key}>
          {step.isGap ? (
            <span aria-hidden="true">…</span>
          ) : (
            <button use={Headless.to(step, { page, pages, onPage })} class="spar-button spar-quiet">
              {step.page}
            </button>
          )}
        </li>
      ))}
      <li>
        <button use={Headless.next({ page, pages, onPage })} class="spar-button spar-quiet">
          Next
        </button>
      </li>
    </ol>
  </nav>
))
