import { Part } from "spar"
import { percentOf } from "./Progress.ts"

const kept = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max))

type Amount = { readonly value: number; readonly min: number; readonly max: number }

export const part = (
  options: Amount & { readonly label: string; readonly text: string },
): Part.Part =>
  Part.make({
    role: "meter",
    "aria-label": options.label,
    "aria-valuemin": options.min,
    "aria-valuemax": options.max,
    "aria-valuenow": kept(options.value, options.min, options.max),
    "aria-valuetext": options.text,
  })

export const bar = ({ value, min, max }: Amount): Part.Part =>
  Part.make({
    style: { inlineSize: `${percentOf(kept(value, min, max) - min, max - min)}%` },
  })
