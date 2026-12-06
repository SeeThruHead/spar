import { Array, Option } from "effect"

export type Track = { readonly count: number; readonly step: number; readonly loop: boolean }

export const lastSnap = ({ count, step }: Track): number =>
  Math.floor(Math.max(count - 1, 0) / step) * step

export const snapsOf = (track: Track): ReadonlyArray<number> =>
  Array.range(0, lastSnap(track) / track.step).map((snap) => snap * track.step)

export const snapped = (index: number, track: Track): number =>
  Math.min(Math.max(Math.floor(index / track.step) * track.step, 0), lastSnap(track))

export const nextOf = (index: number, track: Track): Option.Option<number> => {
  if (index + track.step <= lastSnap(track)) return Option.some(index + track.step)

  return track.loop ? Option.some(0) : Option.none()
}

export const previousOf = (index: number, track: Track): Option.Option<number> => {
  if (index - track.step >= 0) return Option.some(index - track.step)

  return track.loop ? Option.some(lastSnap(track)) : Option.none()
}

export const isShown = (slide: number, index: number, track: Track): boolean =>
  slide >= index && slide < index + track.step

export const shiftOf = (index: number, vertical: boolean): string =>
  `translate${vertical ? "Y" : "X"}(calc(${-index} * var(--slide-size, 100%)))`
