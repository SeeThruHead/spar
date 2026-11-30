import { Events, Handle, Props, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, Schema } from "effect"
import { AccordionView, SectionView } from "./AccordionView.tsx"
import { focusAt, target } from "./roving.ts"

export const Section = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  content: Props.Element,
})

export type Section = typeof Section.Type

const alongTheHeaders: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp", "Home", "End"])

const toggled =
  (id: string, several: boolean) =>
  (open: ReadonlyArray<string>): ReadonlyArray<string> => {
    if (open.includes(id)) return open.filter((other) => other !== id)

    return several ? [...open, id] : [id]
  }

export const Accordion = Effect.fn("Accordion")(
  function* ({
    sections,
    several,
  }: {
    readonly sections: Array.NonEmptyReadonlyArray<Section>
    readonly several: boolean
  }) {
    const open = yield* UiState.make("open", Schema.Array(Schema.String), [])
    const handles = yield* Effect.forEach(sections, () => Handle.make)
    const move = (event: KeyboardEvent, index: number): Action => {
      if (!alongTheHeaders.has(event.key)) return []

      return Option.toArray(target(event.key, index, sections.length)).map((next) => [
        Events.cancel(event),
        focusAt(handles, next),
      ])
    }

    return {
      sections: Array.zip(sections, handles).map(([section, handle], index) => {
        const shown = Reactive.map(open, (ids) => ids.includes(section.id))

        return SectionView({
          ...section,
          handle,
          open: shown,
          closed: Reactive.map(shown, (now) => !now),
          onToggle: UiState.update(open, toggled(section.id, several)),
          onKey: (event) => move(event, index),
        })
      }),
    }
  },
  Effect.map(AccordionView),
  Props.of({ sections: Schema.NonEmptyArray(Section), several: Schema.Boolean }),
)
