import { Events, Handle, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, Schema } from "effect"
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
      open: UiState.value(open),
      sections: Array.zip(sections, handles).map(([section, handle], index) => ({
        ...section,
        handle,
        onToggle: UiState.update(open, toggled(section.id, several)),
        onKey: (event: KeyboardEvent) => move(event, index),
      })),
    }
  },
  Effect.map(
    View.of(({ open, sections }) => (
      <div class="spar-accordion">
        {sections.map((section) => (
          <div key={section.id} class="spar-accordion-section">
            <h3>
              <button
                ref={section.handle}
                type="button"
                id={`${section.id}-header`}
                aria-expanded={open.includes(section.id)}
                aria-controls={`${section.id}-section`}
                onClick={section.onToggle}
                onKeydown={section.onKey}
              >
                {section.title}
              </button>
            </h3>
            <div
              role="region"
              id={`${section.id}-section`}
              aria-labelledby={`${section.id}-header`}
              hidden={!open.includes(section.id)}
            >
              {section.content}
            </div>
          </div>
        ))}
      </div>
    )),
  ),
  Props.of({ sections: Schema.NonEmptyArray(Section), several: Schema.Boolean }),
)
