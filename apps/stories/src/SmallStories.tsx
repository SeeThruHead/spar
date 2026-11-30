import { Effect, Schema } from "effect"
import { Events, UiState, View } from "spar"
import { Avatar, Breadcrumb, Pagination, Progress, Toggle, ToggleGroup } from "@spar/ui"

export const ToggleStory = Effect.fn("ToggleStory")(
  function* () {
    const bold = yield* UiState.make("bold", Schema.Boolean, false)

    return { bold: UiState.value(bold), onToggle: UiState.update(bold, (now) => !now) }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Toggle</h1>
        <Toggle label="Bold" pressed={props.bold} onToggle={props.onToggle} />
        <p>
          The text is <output aria-label="Weight">{props.bold ? "bold" : "regular"}</output>
        </p>
      </section>
    )),
  ),
)

export const ToggleGroupStory = Effect.fn("ToggleGroupStory")(
  function* () {
    const marks = yield* UiState.make("marks", Schema.Array(Schema.String), ["bold"])

    return { marks, shown: UiState.value(marks) }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Toggle group</h1>
        <ToggleGroup
          label="Marks"
          several={true}
          choices={[
            { value: "bold", label: "Bold" },
            { value: "italic", label: "Italic" },
            { value: "underline", label: "Underline" },
          ]}
          value={props.marks}
          onChange={(marks) => UiState.set(props.marks, marks)}
        />
        <p>
          On: <output aria-label="On">{props.shown.join(", ")}</output>
        </p>
      </section>
    )),
  ),
)

export const ProgressStory = Effect.fn("ProgressStory")(
  function* () {
    const done = yield* UiState.make("done", Schema.Int, 2)

    return {
      done: UiState.value(done),
      onMore: UiState.update(done, (now) => Math.min(now + 2, 10)),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Progress</h1>
        <p>Files copied: {props.done} of 10</p>
        <Progress label="Files copied" value={props.done} max={10} />
        <p>
          <button type="button" class="spar-button" onClick={props.onMore}>
            Copy two more
          </button>
        </p>
        <p>Waiting for the server</p>
        <Progress label="Waiting for the server" value={null} max={1} />
      </section>
    )),
  ),
)

export const AvatarStory = () => (
  <section>
    <h1>Avatar</h1>
    <p>
      <Avatar name="Ada Lovelace" src={null} /> <Avatar name="Grace Hopper" src="/missing.png" />
    </p>
  </section>
)

export const BreadcrumbStory = Effect.fn("BreadcrumbStory")(
  function* () {
    const went = yield* UiState.make("went", Schema.String, "Spar")

    return {
      went,
      crumbs: ["Home", "Projects", "Spar"].map((title) => ({
        title,
        href: `#${title.toLowerCase()}`,
        onClick: Events.prevent(UiState.set(went, title)),
      })),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Breadcrumb</h1>
      <Breadcrumb label="Where you are" crumbs={props.crumbs} />
      <p>
        Last followed: <output aria-label="Last followed">{props.went}</output>
      </p>
    </section>
  )),
)

export const PaginationStory = Effect.fn("PaginationStory")(
  function* () {
    const page = yield* UiState.make("page", Schema.Int, 5)

    return {
      page: UiState.value(page),
      onPage: (wanted: number) => UiState.set(page, wanted),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Pagination</h1>
        <Pagination label="Results" page={props.page} pages={12} onPage={props.onPage} />
        <p>
          Showing page <output aria-label="Showing page">{props.page}</output>
        </p>
      </section>
    )),
  ),
)
