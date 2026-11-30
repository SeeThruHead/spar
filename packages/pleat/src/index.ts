import { Array, Effect, Layer, Predicate, Record } from "effect"
import type { Styles } from "spar/jsx-runtime"

export type Core<Style> = {
  readonly Style: {
    readonly mergeAll: (styles: Iterable<Style>) => Style
    readonly use: (style: Style) => string
  }
  readonly Sheet: {
    readonly insert: (atoms: Iterable<never>) => void
    readonly styleTag: (html?: string, options?: { readonly nonce?: string }) => string
  }
}

export type Binding = { readonly name: string; readonly value: string }

type Skipped = false | null | undefined

const isKept = <A>(part: A | Skipped): part is A => Predicate.isNotNullish(part) && part !== false

export const make = <Style>(core: Core<Style>) => ({
  css: (...styles: ReadonlyArray<Style | Skipped>): string =>
    core.Style.use(core.Style.mergeAll(Array.filter(styles, isKept<Style>))),
  styleTag: (rendered?: { readonly html: string }, options?: { readonly nonce?: string }): string =>
    core.Sheet.styleTag(rendered?.html, options),
  layer: Layer.effectDiscard(Effect.sync(() => core.Sheet.insert([]))),
})

export const vars = (...bindings: ReadonlyArray<Binding>): Styles =>
  Record.fromIterableWith(bindings, ({ name, value }) => [name, value])
