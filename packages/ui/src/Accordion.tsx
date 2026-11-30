import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Held, Props, View } from "spar"
import * as Headless from "./headless/Accordion.ts"
import { Values } from "./headless/Choice.ts"

export const Section = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  content: Props.Element,
})

export type Section = typeof Section.Type

export const Accordion = Effect.fn("Accordion")(
  function* (props: {
    readonly sections: Array.NonEmptyReadonlyArray<Section>
    readonly several: boolean
    readonly open?: Held.Given<Values>
  }) {
    return yield* Headless.make({
      sections: props.sections,
      several: props.several,
      open: props.open ?? null,
    })
  },
  Effect.map(
    View.of(({ sections }) => (
      <div class="spar-accordion">
        {sections.map((section) => (
          <div key={section.id} class="spar-accordion-section">
            <h3>
              <button use={section.header}>{section.title}</button>
            </h3>
            <div use={section.region}>{section.content}</div>
          </div>
        ))}
      </div>
    )),
  ),
  Props.of({
    sections: Schema.NonEmptyArray(Section),
    several: Schema.Boolean,
    open: Schema.optionalKey(Held.Given(Values)),
  }),
)
