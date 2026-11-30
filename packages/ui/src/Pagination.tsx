import { Array, Schema } from "effect"
import { Props } from "spar"

type Step = { readonly key: string; readonly page: number; readonly isGap: boolean }

const pageStep = (page: number): Step => ({ key: `page-${page}`, page, isGap: false })

const gap = (after: number): Step => ({ key: `gap-${after}`, page: after, isGap: true })

const between = (last: number, next: number): ReadonlyArray<Step> => {
  if (next - last === 2) return [pageStep(last + 1)]

  return next - last > 2 ? [gap(last)] : []
}

export const stepsOf = (page: number, pages: number): ReadonlyArray<Step> => {
  const near = [1, page - 1, page, page + 1, pages].filter((each) => each >= 1 && each <= pages)
  const kept = Array.dedupe(near)

  return kept.flatMap((each, index) => [...between(kept[index - 1] ?? each, each), pageStep(each)])
}

export const Pagination = Props.view({
  label: Schema.String,
  page: Schema.Int,
  pages: Schema.Int,
  onPage: Props.Callback(Schema.Int),
})(({ label, page, pages, onPage }) => (
  <nav class="spar-pagination" aria-label={label}>
    <ol>
      <li>
        <button
          type="button"
          class="spar-button spar-quiet"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
      </li>
      {stepsOf(page, pages).map((step) => (
        <li key={step.key}>
          {step.isGap ? (
            <span aria-hidden="true">…</span>
          ) : (
            <button
              type="button"
              class="spar-button spar-quiet"
              aria-label={`Page ${step.page}`}
              aria-current={step.page === page ? "page" : null}
              onClick={() => onPage(step.page)}
            >
              {step.page}
            </button>
          )}
        </li>
      ))}
      <li>
        <button
          type="button"
          class="spar-button spar-quiet"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </li>
    </ol>
  </nav>
))
