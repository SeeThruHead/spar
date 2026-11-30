import { Array } from "effect"
import { Part } from "spar"
import type { Action } from "spar"

export type Step = { readonly key: string; readonly page: number; readonly isGap: boolean }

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

type At = {
  readonly page: number
  readonly pages: number
  readonly onPage: (page: number) => Action
}

export const nav = (label: string): Part.Part => Part.make({ "aria-label": label })

export const previous = ({ page, onPage }: At): Part.Part =>
  Part.make({ type: "button", disabled: page <= 1, onClick: () => onPage(page - 1) })

export const next = ({ page, pages, onPage }: At): Part.Part =>
  Part.make({ type: "button", disabled: page >= pages, onClick: () => onPage(page + 1) })

export const to = (step: Step, { page, onPage }: At): Part.Part =>
  Part.make({
    type: "button",
    "aria-label": `Page ${step.page}`,
    "aria-current": step.page === page ? "page" : null,
    onClick: () => onPage(step.page),
  })
