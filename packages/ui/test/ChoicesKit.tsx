import { Effect, Schema, SubscriptionRef } from "effect"
import { Events, Form, Reactive, View } from "spar"
import { Accordion, RadioGroup } from "../src/index.ts"
import { TextView } from "./KitView.tsx"

const Choice = Schema.Struct({
  plan: Schema.String.check(
    Schema.makeFilter((plan) => ["free", "team"].includes(plan) || "Pick a plan"),
  ),
})

export const Plans = Effect.fn("Plans")(
  function* () {
    const form = yield* Form.make(Choice, { plan: "" })
    const saved = yield* SubscriptionRef.make("nothing")

    return {
      plan: RadioGroup({
        id: "plan",
        label: "Plan",
        field: form.field("plan"),
        choices: [
          { value: "free", label: "Free" },
          { value: "team", label: "Team" },
        ],
      }),
      saved: Reactive.fromRef(saved),
      onSubmit: form.submit(({ plan }) => SubscriptionRef.set(saved, plan)),
      onReset: form.reset,
    }
  },
  Effect.map((props) => (
    <form aria-label="Plan form" onSubmit={Events.prevent(props.onSubmit)}>
      {props.plan}
      <button type="submit">Save</button>
      <button type="button" onClick={props.onReset}>
        Start over
      </button>
      <output aria-label="Saved">{props.saved}</output>
    </form>
  )),
)

const sections = [
  { id: "first", title: "First", content: TextView({ text: "The first" }) },
  { id: "second", title: "Second", content: TextView({ text: "The second" }) },
  { id: "third", title: "Third", content: TextView({ text: "The third" }) },
] as const

export const OneAtATime = Effect.fn("OneAtATime")(
  function* () {
    return { accordion: yield* View.mount(Accordion, { sections, several: false }) }
  },
  Effect.map((props) => <main>{props.accordion}</main>),
)

export const Several = Effect.fn("Several")(
  function* () {
    return { accordion: yield* View.mount(Accordion, { sections, several: true }) }
  },
  Effect.map((props) => <main>{props.accordion}</main>),
)
