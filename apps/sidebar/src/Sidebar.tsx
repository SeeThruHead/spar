import { Effect, Option, Schema, pipe } from "effect"
import { Events, Form, Outbox, Reactive, Router, UiState, View } from "spar"
import type { Action } from "spar"
import { Button, Dialog, Menu, Toast } from "@spar/ui"
import { AgentStarts, BoardStore } from "./BoardStore.ts"
import { AgentId, SpaceId, countsOf, needsYou, sectionsOf, tagsOf } from "./domain.ts"
import type { Agent, Section } from "./domain.ts"
import { agentRoute } from "./routes.ts"
import { MoveFormView, NameFormView } from "./SidebarView.tsx"

const Editing = Schema.TaggedUnion({
  Nothing: {},
  Starting: {},
  AddingProject: {},
  Tagging: { id: AgentId },
  Moving: { id: AgentId },
})

type Editing = typeof Editing.Type

const Dragged = Schema.Struct({ kind: Schema.Literals(["agent", "space"]), id: Schema.String })

type Dragged = typeof Dragged.Type

type Dragging = {
  readonly dragged: UiState.UiState<Dragged | null>
  readonly over: UiState.UiState<string | null>
}

const lifted = (kind: Dragged["kind"], id: string): Dragged | null => ({ kind, id })

const carried = (event: DragEvent, id: string): Action =>
  Effect.sync(() => event.dataTransfer?.setData("text/plain", id))

const settled = (dragging: Dragging): Action => [
  UiState.set(dragging.dragged, null),
  UiState.set(dragging.over, null),
]

const agentUnder = (event: DragEvent): AgentId | null => {
  if (!(event.target instanceof Element)) return null

  const id = event.target.closest("[data-agent]")?.getAttribute("data-agent")

  return id === null || id === undefined ? null : AgentId.make(id)
}

const Named = Schema.Struct({
  name: Schema.String.check(Schema.makeFilter((text) => text.trim().length > 0 || "Enter a name")),
})

const noProject = "none"

const AgentRow = Effect.fn("AgentRow")(
  function* (props: {
    readonly agent: Reactive.Reactive<Agent>
    readonly id: string
    readonly editing: UiState.UiState<Editing>
    readonly dragging: Dragging
  }) {
    const store = yield* BoardStore
    const router = yield* Router.Router
    const id = AgentId.make(props.id)
    const first = yield* props.agent.get

    return {
      id: props.id,
      agent: props.agent,
      dragged: UiState.value(props.dragging.dragged),
      onLift: (event: DragEvent) => [
        carried(event, props.id),
        UiState.set(props.dragging.dragged, lifted("agent", props.id)),
      ],
      onRest: settled(props.dragging),
      link: router.link(agentRoute, { id: props.id }),
      label: `Actions for ${first.name}`,
      items: [
        { label: "Pin or unpin", onChoose: store.commands.pinToggled({ id }) },
        {
          label: "Edit tags",
          onChoose: UiState.set(props.editing, Editing.cases.Tagging.make({ id })),
        },
        {
          label: "Move to a project",
          onChoose: UiState.set(props.editing, Editing.cases.Moving.make({ id })),
        },
        { label: "Move up", onChoose: store.commands.agentNudged({ id, by: -1 }) },
        { label: "Move down", onChoose: store.commands.agentNudged({ id, by: 1 }) },
      ],
    }
  },
  Effect.map(
    View.of((props) => (
      <li
        class={{ agent: true, lifted: props.dragged?.id === props.id }}
        draggable={true}
        data-agent={props.id}
        data-status={props.agent.status}
        onDragstart={props.onLift}
        onDragend={props.onRest}
      >
        <a
          href={props.link.href}
          onClick={props.link.onClick}
          onPointerenter={props.link.onIntent}
          onFocus={props.link.onIntent}
        >
          <span class="agent-name">{props.agent.name}</span>
          <span class="agent-status">{props.agent.status}</span>
          <span class="agent-tags">{props.agent.tags.join(", ")}</span>
        </a>
        <Menu label={props.label} text="Actions" items={props.items} />
      </li>
    )),
  ),
)

type SectionProps = {
  readonly section: Reactive.Reactive<Section>
  readonly sectionKey: string
  readonly editing: UiState.UiState<Editing>
  readonly dragging: Dragging
}

const SectionPanel = Effect.fn("SectionPanel")(
  function* (props: SectionProps) {
    const store = yield* BoardStore
    const space = SpaceId.make(props.sectionKey)
    const dropped = (event: DragEvent) =>
      Effect.flatMap(props.dragging.dragged.get, (now) => {
        if (now === null) return Effect.void
        if (now.kind === "space") {
          return store.commands.spaceDropped({ id: SpaceId.make(now.id), before: props.sectionKey })
        }

        return store.commands.agentDropped({
          id: AgentId.make(now.id),
          section: props.sectionKey,
          before: agentUnder(event),
        })
      })

    return {
      section: props.section,
      sectionKey: props.sectionKey,
      editing: props.editing,
      dragging: props.dragging,
      over: UiState.value(props.dragging.over),
      onToggle: store.commands.sectionToggled({ key: props.sectionKey }),
      onLift: (event: DragEvent) => [
        carried(event, props.sectionKey),
        UiState.set(props.dragging.dragged, lifted("space", props.sectionKey)),
      ],
      onRest: settled(props.dragging),
      onOver: Events.prevent(UiState.set(props.dragging.over, props.sectionKey)),
      onDrop: Events.prevent((event: DragEvent) => [dropped(event), settled(props.dragging)]),
      onUp: store.commands.spaceNudged({ id: space, by: -1 }),
      onDown: store.commands.spaceNudged({ id: space, by: 1 }),
    }
  },
  Effect.map(
    View.of((props) => (
      <section
        class={{ group: true, "drop-here": props.over === props.sectionKey }}
        aria-label={props.section.title}
        onDragover={props.onOver}
        onDrop={props.onDrop}
      >
        <div
          class="group-head"
          draggable={props.section.movable}
          onDragstart={props.onLift}
          onDragend={props.onRest}
        >
          <h2>
            <button
              type="button"
              class="group-toggle"
              aria-expanded={!props.section.collapsed}
              onClick={props.onToggle}
            >
              <span>{props.section.title}</span>
              <span class="group-count">{countsOf(props.section)}</span>
            </button>
          </h2>
          <span class="group-moves" hidden={!props.section.movable}>
            <button
              type="button"
              class="group-move"
              aria-label={`Move ${props.section.title} up`}
              onClick={props.onUp}
            >
              ↑
            </button>
            <button
              type="button"
              class="group-move"
              aria-label={`Move ${props.section.title} down`}
              onClick={props.onDown}
            >
              ↓
            </button>
          </span>
        </div>
        <ul>
          {props.section.rows.map((agent) => (
            <AgentRow
              key={agent.id}
              id={agent.id}
              agent={View.live(agent)}
              editing={props.editing}
              dragging={props.dragging}
            />
          ))}
        </ul>
      </section>
    )),
  ),
)

type FormProps = { readonly editing: UiState.UiState<Editing>; readonly onClose: Action }

const StartForm = Effect.fn("StartForm")(
  function* ({ onClose }: FormProps) {
    const starts = yield* AgentStarts
    const toasts = yield* Toast.Toasts
    const form = yield* Form.make(Named, { name: "" })

    return {
      id: "agent-name",
      label: "What should it work on?",
      hint: "A short name for the task",
      action: "Start agent",
      field: form.field("name"),
      busy: form.submitting,
      onSubmit: form.submitThen(
        ({ name }) =>
          Effect.andThen(
            starts.start(name.trim()),
            toasts.show({ message: `Started ${name.trim()}`, tone: "success" }),
          ),
        onClose,
      ),
    }
  },
  Effect.map(View.of(NameFormView)),
)

const ProjectForm = Effect.fn("ProjectForm")(
  function* ({ onClose }: FormProps) {
    const store = yield* BoardStore
    const form = yield* Form.make(Named, { name: "" })

    return {
      id: "project-name",
      label: "Project name",
      hint: "Agents can be moved into it afterwards",
      action: "Add project",
      field: form.field("name"),
      busy: form.submitting,
      onSubmit: form.submitThen(
        ({ name }) => store.commands.spaceAdded({ name: name.trim() }),
        onClose,
      ),
    }
  },
  Effect.map(View.of(NameFormView)),
)

const agentBeingEdited = (now: Editing): Option.Option<AgentId> =>
  Editing.match(now, {
    Nothing: () => Option.none(),
    Starting: () => Option.none(),
    AddingProject: () => Option.none(),
    Tagging: ({ id }) => Option.some(id),
    Moving: ({ id }) => Option.some(id),
  })

const editedAgent = Effect.fnUntraced(function* (editing: UiState.UiState<Editing>) {
  const store = yield* BoardStore
  const now = yield* editing.get
  const agents = yield* store.select.agents.get

  return Option.flatMap(agentBeingEdited(now), (id) =>
    Option.fromNullishOr(agents.find((agent) => agent.id === id)),
  )
})

const TagsForm = Effect.fn("TagsForm")(
  function* ({ editing, onClose }: FormProps) {
    const store = yield* BoardStore
    const agent = yield* editedAgent(editing)
    const tags = Option.match(agent, { onNone: () => "", onSome: (found) => found.tags.join(", ") })
    const form = yield* Form.make(Schema.Struct({ name: Schema.String }), { name: tags })

    return {
      id: "agent-tags",
      label: "Tags",
      hint: "Separate tags with commas",
      action: "Save tags",
      field: form.field("name"),
      busy: form.submitting,
      onSubmit: form.submitThen(
        ({ name }) =>
          Effect.forEach(
            Option.toArray(agent),
            (found) => store.commands.tagged({ id: found.id, tags: tagsOf(name) }),
            { discard: true },
          ),
        onClose,
      ),
    }
  },
  Effect.map(View.of(NameFormView)),
)

const MoveForm = Effect.fn("MoveForm")(
  function* ({ editing, onClose }: FormProps) {
    const store = yield* BoardStore
    const agent = yield* editedAgent(editing)
    const spaces = yield* store.select.spaces.get
    const current = Option.match(agent, {
      onNone: () => noProject,
      onSome: (found) => found.spaceId ?? noProject,
    })
    const form = yield* Form.make(Schema.Struct({ project: Schema.String }), { project: current })
    const field = form.field("project")

    return {
      busy: form.submitting,
      field,
      options: [
        { value: noProject, label: "No project" },
        ...spaces.map((space) => ({ value: space.id, label: space.name })),
      ],
      onSubmit: form.submitThen(
        ({ project }) =>
          Effect.forEach(
            Option.toArray(agent),
            (found) =>
              store.commands.moved({
                id: found.id,
                spaceId: project === noProject ? null : SpaceId.make(project),
              }),
            { discard: true },
          ),
        onClose,
      ),
    }
  },
  Effect.map(View.of(MoveFormView)),
)

const dialogs = Effect.fnUntraced(function* (editing: UiState.UiState<Editing>) {
  const onClose = UiState.set(editing, Editing.cases.Nothing.make({}))
  const shared = { editing, onClose }
  const closing = { onClose }
  const when = (tag: Editing["_tag"]) => Reactive.map(editing, Editing.guards[tag])

  return [
    yield* pipe(
      when("Starting"),
      Reactive.when(
        Dialog({ id: "start", title: "Start an agent" }, View.mount(StartForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("AddingProject"),
      Reactive.when(
        Dialog({ id: "project", title: "New project" }, View.mount(ProjectForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("Tagging"),
      Reactive.when(
        Dialog({ id: "tags", title: "Edit tags" }, View.mount(TagsForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("Moving"),
      Reactive.when(
        Dialog({ id: "move", title: "Move to a project" }, View.mount(MoveForm, shared)),
        closing,
      ),
    ),
  ]
})

export const Sidebar = Effect.fn("Sidebar")(
  function* () {
    const store = yield* BoardStore
    const outbox = yield* Outbox.Outbox
    const online = yield* Events.online
    const filter = yield* UiState.make("filter", Schema.String, "")
    const editing = yield* UiState.make("editing", Editing, Editing.cases.Nothing.make({}))
    const dragging: Dragging = {
      dragged: yield* UiState.make("dragged", Schema.NullOr(Dragged), null),
      over: yield* UiState.make("over", Schema.NullOr(Schema.String), null),
    }
    const shown = yield* Reactive.zip(store.select.board, filter)

    return {
      filter,
      onFilter: (event: { readonly currentTarget: { readonly value: string } }) =>
        UiState.set(filter, event.currentTarget.value),
      board: store.select.board,
      unsent: outbox.pending,
      online,
      sections: Reactive.map(shown, ([board, text]) => sectionsOf(board, text)),
      editing,
      dragging,
      onStart: UiState.set(editing, Editing.cases.Starting.make({})),
      onAddProject: UiState.set(editing, Editing.cases.AddingProject.make({})),
      dialogs: yield* dialogs(editing),
    }
  },
  Effect.map(
    View.of((props) => (
      <nav class="sidebar" aria-label="Agents">
        <p class="summary">
          <output aria-label="Waiting on you">{needsYou(props.board)}</output> waiting on you
          <span class="summary-net">
            <output aria-label="Connection">{props.online ? "Online" : "Offline"}</output>
            {", "}
            <output aria-label="Not yet sent">{props.unsent}</output> not yet sent
          </span>
        </p>
        <label class="filter">
          Filter agents
          <input type="search" value={props.filter} onInput={props.onFilter} />
        </label>
        <div class="actions">
          <Button label="Start an agent" tone="primary" disabled={false} onPress={props.onStart} />
          <Button label="New project" tone="quiet" disabled={false} onPress={props.onAddProject} />
        </div>
        {props.sections.map((section) => (
          <SectionPanel
            key={section.key}
            sectionKey={section.key}
            section={View.live(section)}
            editing={props.editing}
            dragging={props.dragging}
          />
        ))}
        {props.dialogs}
      </nav>
    )),
  ),
)
