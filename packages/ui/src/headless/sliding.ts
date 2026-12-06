import { Array, Option } from "effect"

export type Bounds = { readonly min: number; readonly max: number; readonly step: number }

export type Gap = { readonly minRange: number; readonly push: boolean }

const decimalsOf = (step: number): number => (String(step).split(".")[1] ?? "").length

const clamped = (value: number, { min, max }: Bounds): number => Math.min(max, Math.max(min, value))

export const within = (values: ReadonlyArray<number>, bounds: Bounds): ReadonlyArray<number> =>
  values.map((value) => clamped(value, bounds))

export const snapped = (value: number, bounds: Bounds): number => {
  const steps = Math.round((value - bounds.min) / bounds.step)

  return clamped(
    Number((bounds.min + steps * bounds.step).toFixed(decimalsOf(bounds.step))),
    bounds,
  )
}

const moves: Readonly<Record<string, (value: number, bounds: Bounds) => number>> = {
  ArrowRight: (value, { step }) => value + step,
  ArrowUp: (value, { step }) => value + step,
  ArrowLeft: (value, { step }) => value - step,
  ArrowDown: (value, { step }) => value - step,
  PageUp: (value, { step }) => value + step * 10,
  PageDown: (value, { step }) => value - step * 10,
  Home: (_, { min }) => min,
  End: (_, { max }) => max,
}

export const keyedTo = (key: string, value: number, bounds: Bounds): Option.Option<number> =>
  Option.map(Option.fromNullishOr(moves[key]), (move) => snapped(move(value, bounds), bounds))

export const fractionOf = (value: number, { min, max }: Bounds): number =>
  max === min ? 0 : (value - min) / (max - min)

export const valueAt = (fraction: number, bounds: Bounds): number =>
  snapped(bounds.min + fraction * (bounds.max - bounds.min), bounds)

export const nearestTo = (values: ReadonlyArray<number>, value: number): number => {
  const distances = values.map((now) => Math.abs(now - value))

  return distances.indexOf(Math.min(...distances))
}

const lowerPlaced = (next: number, upper: number, bounds: Bounds, gap: Gap) => {
  const room = bounds.max - gap.minRange
  const lower = Math.min(next, room)
  if (lower <= upper - gap.minRange) return [lower, upper]
  if (!gap.push) return [upper - gap.minRange, upper]

  return [lower, lower + gap.minRange]
}

const upperPlaced = (next: number, lower: number, bounds: Bounds, gap: Gap) => {
  const room = bounds.min + gap.minRange
  const upper = Math.max(next, room)
  if (upper >= lower + gap.minRange) return [lower, upper]
  if (!gap.push) return [lower, lower + gap.minRange]

  return [upper - gap.minRange, upper]
}

export const placed = (
  values: ReadonlyArray<number>,
  index: number,
  next: number,
  bounds: Bounds,
  gap: Gap,
): ReadonlyArray<number> => {
  const [lower, upper] = values
  if (lower === undefined || upper === undefined) return [next]
  if (index === 0) return lowerPlaced(next, upper, bounds, gap)

  return upperPlaced(next, lower, bounds, gap)
}

export const isSame = (one: ReadonlyArray<number>, other: ReadonlyArray<number>): boolean =>
  Array.makeEquivalence((a: number, b: number) => a === b)(one, other)
