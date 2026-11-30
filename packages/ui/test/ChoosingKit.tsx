import { Effect, Schema } from "effect"
import { Form, Reactive, UiState, View } from "spar"
import type { Held } from "spar"
import {
  Accordion,
  Collapsible,
  NavigationMenu,
  RadioGroup,
  Table,
  Tabs,
  Toggle,
} from "../src/index.ts"
import * as Headless from "../src/headless/index.ts"
import { TextView } from "./KitView.tsx"

const plans = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
]

const Plan = Schema.Struct({ plan: Schema.String.check(Schema.isNonEmpty()) })

export const Twins = Effect.fn("Twins")(
  function* () {
    const on = yield* UiState.make("on", Schema.Boolean, false)
    const form = yield* Form.make(Plan, { plan: "" })
    const onToggle = UiState.update(on, (now) => !now)

    return {
      on: UiState.value(on),
      onToggle,
      toggle: Headless.Toggle.part({ pressed: on, onToggle }),
      styled: RadioGroup({ id: "plan", label: "Plan", field: form.field("plan"), choices: plans }),
      plans,
      field: form.field("plan"),
      problem: form.field("plan").error,
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <section aria-label="styled">
          <Toggle label="Bold" pressed={props.on} onToggle={props.onToggle} />
          {props.styled}
        </section>
        <section aria-label="own">
          <button use={props.toggle}>Bold</button>
          <div use={Headless.RadioGroup.group("plan", props.field)}>
            <span use={Headless.RadioGroup.label("plan")}>Plan</span>
            {props.plans.map((choice) => (
              <label key={choice.value} use={Headless.RadioGroup.labelled("plan", choice)}>
                <input use={Headless.RadioGroup.input("plan", props.field, choice)} />
                {choice.label}
              </label>
            ))}
            <p use={Headless.RadioGroup.problem("plan")}>{props.problem}</p>
          </div>
        </section>
      </main>
    )),
  ),
)

const tabs = [
  { id: "one", title: "One", content: TextView({ text: "The first" }) },
  { id: "two", title: "Two", content: TextView({ text: "The second" }) },
] as const

const entries = [
  { id: "docs", title: "Docs", links: [{ title: "Guides", href: "#guides", onClick: [] }] },
  { id: "more", title: "More", links: [{ title: "Blog", href: "#blog", onClick: [] }] },
] as const

const columns = [{ id: "name", title: "Name", kind: "text" }] as const

const rows = [
  { id: "b", cells: { name: "Ben" } },
  { id: "a", cells: { name: "Ada" } },
]

type Asked<A> = Held.Given<A>["onAsk"]

export const Choosing = Effect.fn("Choosing")(
  function* ({ allowed }: { readonly allowed: boolean }) {
    const asked = yield* UiState.make("asked", Schema.String, "")
    const tab = yield* UiState.make("tab", Schema.String, "one")
    const sections = yield* UiState.make("sections", Schema.Array(Schema.String), [])
    const more = yield* UiState.make("more", Schema.Boolean, true)
    const entry = yield* UiState.make("entry", Schema.String, "docs")
    const sort = yield* UiState.make("sort", Headless.Table.Sort, { column: "", isDown: false })
    const answering =
      <A,>(state: UiState.UiState<A>): Asked<A> =>
      (next, reason) => [
        UiState.update(asked, (now) => `${now}${JSON.stringify(next)} ${reason}, `),
        allowed ? UiState.set(state, next) : [],
      ]

    return {
      asked,
      tab: { value: tab, onAsk: answering(tab) },
      sections: { value: sections, onAsk: answering(sections) },
      more: { value: more, onAsk: answering(more) },
      entry: { value: entry, onAsk: answering(entry) },
      sort: { value: sort, onAsk: answering(sort) },
      rows: Reactive.succeed(rows),
      content: TextView({ text: "More of it" }),
    }
  },
  Effect.map((props) => (
    <main>
      <Tabs label="Parts" tabs={tabs} selected={props.tab} />
      <Accordion sections={tabs} several={true} open={props.sections} />
      <Collapsible
        id="more"
        label="Show more"
        startsOpen={false}
        content={props.content}
        open={props.more}
      />
      <NavigationMenu label="Site" entries={entries} open={props.entry} />
      <Table label="People" columns={columns} rows={props.rows} empty="None" sort={props.sort} />
      <output aria-label="asked">{props.asked}</output>
    </main>
  )),
)

export const Uncontrolled = Effect.fn("Uncontrolled")(
  function* () {
    const group = yield* Headless.ToggleGroup.make({
      label: "Style",
      several: true,
      choices: [plans[0] ?? { value: "", label: "" }, ...plans.slice(1)],
      value: null,
    })
    const boxes = yield* Headless.CheckboxGroup.make({ id: "boxes", choices: plans, value: null })

    return { group, boxes }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <div use={props.group.group}>
          {props.group.choices.map((choice) => (
            <button key={choice.value} use={choice.part}>
              {choice.label}
            </button>
          ))}
        </div>
        <div use={props.boxes.group}>
          <span use={props.boxes.label}>Boxes</span>
          <label use={props.boxes.allLabelled}>
            <input use={props.boxes.all} />
            All
          </label>
          {props.boxes.choices.map((choice) => (
            <label key={choice.value} use={choice.labelled}>
              <input use={choice.input} />
              {choice.label}
            </label>
          ))}
        </div>
      </main>
    )),
  ),
)
