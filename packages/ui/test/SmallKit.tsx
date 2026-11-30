import { Effect, Schema } from "effect"
import { Events, Reactive, UiState, View } from "spar"
import { Avatar, Breadcrumb, Pagination, Progress, Toggle, ToggleGroup } from "../src/index.ts"

export const Toggles = Effect.fn("Toggles")(
  function* () {
    const bold = yield* UiState.make("bold", Schema.Boolean, false)
    const size = yield* UiState.make("size", Schema.Array(Schema.String), [])
    const marks = yield* UiState.make("marks", Schema.Array(Schema.String), ["b"])

    return { bold, size, marks, isBold: UiState.value(bold) }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Toggle
          label="Bold"
          pressed={props.isBold}
          onToggle={UiState.update(props.bold, (now) => !now)}
        />
        <ToggleGroup
          label="Size"
          several={false}
          choices={[
            { value: "s", label: "Small" },
            { value: "m", label: "Medium" },
            { value: "l", label: "Large" },
          ]}
          value={props.size}
          onChange={(value) => UiState.set(props.size, value)}
        />
        <ToggleGroup
          label="Marks"
          several={true}
          choices={[
            { value: "a", label: "Accent" },
            { value: "b", label: "Bar" },
          ]}
          value={props.marks}
          onChange={(value) => UiState.set(props.marks, value)}
        />
      </main>
    )),
  ),
)

export const Loading = Effect.fn("Loading")(
  function* () {
    const done = yield* UiState.make("done", Schema.NullOr(Schema.Int), null)

    return {
      done: UiState.value(done),
      onStart: UiState.set(done, 5),
      onPast: UiState.set(done, 50),
      onBefore: UiState.set(done, -3),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Progress label="Upload" value={props.done} max={20} />
        <button onClick={props.onStart}>Start</button>
        <button onClick={props.onPast}>Past</button>
        <button onClick={props.onBefore}>Before</button>
      </main>
    )),
  ),
)

export const People = () => (
  <main>
    <Avatar name="Ada King Lovelace" src={null} />
    <Avatar name="Grace" src="/grace.png" />
  </main>
)

export const Trail = Effect.fn("Trail")(
  function* () {
    const went = yield* UiState.make("went", Schema.String, "nowhere")

    return {
      went,
      crumbs: ["Home", "Projects", "Spar"].map((title) => ({
        title,
        href: `/${title.toLowerCase()}`,
        onClick: Events.prevent(UiState.set(went, title)),
      })),
    }
  },
  Effect.map((props) => (
    <main>
      <Breadcrumb label="Where you are" crumbs={props.crumbs} />
      <output aria-label="Went">{props.went}</output>
    </main>
  )),
)

export const Pages = Effect.fn("Pages")(
  function* () {
    const page = yield* UiState.make("page", Schema.Int, 1)

    return { page, at: Reactive.map(page, String) }
  },
  Effect.map((props) => (
    <main>
      <Pagination
        label="Results"
        page={UiState.value(props.page)}
        pages={9}
        onPage={(page) => UiState.set(props.page, page)}
      />
      <output aria-label="At">{props.at}</output>
    </main>
  )),
)
