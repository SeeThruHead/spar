import { Part } from "spar"

export const percentOf = (value: number, max: number): number =>
  max <= 0 ? 0 : Math.min(Math.max((value / max) * 100, 0), 100)

const widthOf = (value: number | null, max: number): string | null =>
  value === null ? null : `${percentOf(value, max)}%`

const reached = (value: number | null, max: number): number | null =>
  value === null ? null : Math.min(Math.max(value, 0), max)

type Amount = { readonly value: number | null; readonly max: number }

export const part = ({ label, value, max }: Amount & { readonly label: string }): Part.Part =>
  Part.make({
    role: "progressbar",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": reached(value, max),
    "data-state": value === null ? "waiting" : "known",
  })

export const bar = ({ value, max }: Amount): Part.Part =>
  Part.make({ style: { inlineSize: widthOf(value, max) } })
