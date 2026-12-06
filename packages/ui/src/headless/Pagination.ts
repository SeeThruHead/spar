import { Array } from "effect"
import { Part } from "spar"
import type { Action } from "spar"

export type Step = { readonly key: string; readonly page: number; readonly isGap: boolean }

export type Layout = {
  readonly siblings?: number
  readonly boundaries?: number
  readonly start?: number
}

const pageStep = (page: number): Step => ({ key: `page-${page}`, page, isGap: false })

const gap = (after: number): Step => ({ key: `gap-${after}`, page: after, isGap: true })

const between = (last: number, next: number): ReadonlyArray<Step> => {
  if (next - last === 2) return [pageStep(last + 1)]

  return next - last > 2 ? [gap(last)] : []
}

const run = (from: number, count: number): ReadonlyArray<number> =>
  count > 0 ? Array.makeBy(count, (index) => from + index) : []

export const stepsOf = (page: number, pages: number, layout: Layout = {}): ReadonlyArray<Step> => {
  const { siblings = 1, boundaries = 1, start = 1 } = layout
  const near = [
    ...run(start, boundaries),
    ...run(page - siblings, siblings * 2 + 1),
    ...run(pages - boundaries + 1, boundaries),
  ]
  const kept = Array.dedupe(
    near.filter((each) => each >= start && each <= pages).toSorted((one, other) => one - other),
  )

  return kept.flatMap((each, index) => [...between(kept[index - 1] ?? each, each), pageStep(each)])
}

export type At = {
  readonly page: number
  readonly pages: number
  readonly onPage: (page: number) => Action
  readonly start?: number
  readonly disabled?: boolean
  readonly label?: ((page: number) => string) | null
}

const startOf = (at: At): number => at.start ?? 1

const isFirst = (at: At): boolean => at.page <= startOf(at)

const isLast = ({ page, pages }: At): boolean => page >= pages

const control = (at: At, isAtEnd: boolean, page: number): Part.Part =>
  Part.make({
    type: "button",
    disabled: at.disabled === true || isAtEnd,
    onClick: () => at.onPage(page),
  })

export const nav = (label: string): Part.Part => Part.make({ "aria-label": label })

export const first = (at: At): Part.Part => control(at, isFirst(at), startOf(at))

export const previous = (at: At): Part.Part => control(at, isFirst(at), at.page - 1)

export const next = (at: At): Part.Part => control(at, isLast(at), at.page + 1)

export const last = (at: At): Part.Part => control(at, isLast(at), at.pages)

const named = (label: At["label"], page: number): string | null => {
  if (label === null) return null

  return label === undefined ? `Page ${page}` : label(page)
}

export const to = (step: Step, at: At): Part.Part =>
  Part.make({
    type: "button",
    disabled: at.disabled === true,
    "aria-label": named(at.label, step.page),
    "aria-current": step.page === at.page ? "page" : null,
    onClick: () => at.onPage(step.page),
  })
