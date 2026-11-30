import { Events, Reactive } from "spar"
import type { Action, Element, Form, Handler, Router, UiState } from "spar"
import { Button, SubmitButton, TextField } from "@spar/ui"
import { countsOf } from "./domain.ts"
import type { Agent, Section } from "./domain.ts"

export const AgentRowView = (props: {
  readonly id: string
  readonly agent: Reactive.Reactive<Agent>
  readonly lifted: Reactive.Reactive<boolean>
  readonly onLift: Handler<DragEvent>
  readonly onRest: Action
  readonly link: Router.Link
  readonly menu: Element
}) => (
  <li
    class={{ agent: true, lifted: props.lifted }}
    draggable={true}
    data-agent={props.id}
    data-status={Reactive.map(props.agent, (now) => now.status)}
    onDragstart={props.onLift}
    onDragend={props.onRest}
  >
    <a
      href={props.link.href}
      onClick={props.link.onClick}
      onPointerenter={props.link.onIntent}
      onFocus={props.link.onIntent}
    >
      <span class="agent-name">{Reactive.map(props.agent, (now) => now.name)}</span>
      <span class="agent-status">{Reactive.map(props.agent, (now) => now.status)}</span>
      <span class="agent-tags">{Reactive.map(props.agent, (now) => now.tags.join(", "))}</span>
    </a>
    {props.menu}
  </li>
)

const fixed = (section: Reactive.Reactive<Section>) => Reactive.map(section, (now) => !now.movable)

export const SectionView = (props: {
  readonly section: Reactive.Reactive<Section>
  readonly rows: Element
  readonly over: Reactive.Reactive<boolean>
  readonly onToggle: Action
  readonly onLift: Handler<DragEvent>
  readonly onRest: Action
  readonly onOver: Handler<DragEvent>
  readonly onDrop: Handler<DragEvent>
  readonly onUp: Action
  readonly onDown: Action
}) => (
  <section
    class={{ group: true, "drop-here": props.over }}
    aria-label={Reactive.map(props.section, (now) => now.title)}
    onDragover={props.onOver}
    onDrop={props.onDrop}
  >
    <div
      class="group-head"
      draggable={Reactive.map(props.section, (now) => now.movable)}
      onDragstart={props.onLift}
      onDragend={props.onRest}
    >
      <h2>
        <button
          type="button"
          class="group-toggle"
          aria-expanded={Reactive.map(props.section, (now) => !now.collapsed)}
          onClick={props.onToggle}
        >
          <span>{Reactive.map(props.section, (now) => now.title)}</span>
          <span class="group-count">{Reactive.map(props.section, countsOf)}</span>
        </button>
      </h2>
      <span class="group-moves" hidden={fixed(props.section)}>
        <button
          type="button"
          class="group-move"
          aria-label={Reactive.map(props.section, (now) => `Move ${now.title} up`)}
          onClick={props.onUp}
        >
          ↑
        </button>
        <button
          type="button"
          class="group-move"
          aria-label={Reactive.map(props.section, (now) => `Move ${now.title} down`)}
          onClick={props.onDown}
        >
          ↓
        </button>
      </span>
    </div>
    <ul>{props.rows}</ul>
  </section>
)

export const SidebarView = (props: {
  readonly filter: UiState.UiState<string>
  readonly onFilter: Handler<{ readonly currentTarget: { readonly value: string } }>
  readonly waiting: Reactive.Reactive<number>
  readonly unsent: Reactive.Reactive<number>
  readonly online: Reactive.Reactive<string>
  readonly idle: Reactive.Reactive<boolean>
  readonly sections: Element
  readonly onStart: Action
  readonly onAddProject: Action
  readonly dialogs: ReadonlyArray<Element>
}) => (
  <nav class="sidebar" aria-label="Agents">
    <p class="summary">
      <output aria-label="Waiting on you">{props.waiting}</output> waiting on you
      <span class="summary-net">
        <output aria-label="Connection">{props.online}</output>
        {", "}
        <output aria-label="Not yet sent">{props.unsent}</output> not yet sent
      </span>
    </p>
    <label class="filter">
      Filter agents
      <input type="search" value={props.filter} onInput={props.onFilter} />
    </label>
    <div class="actions">
      <Button label="Start an agent" tone="primary" disabled={props.idle} onPress={props.onStart} />
      <Button label="New project" tone="quiet" disabled={props.idle} onPress={props.onAddProject} />
    </div>
    {props.sections}
    {props.dialogs}
  </nav>
)

export const NameFormView = (props: {
  readonly id: string
  readonly label: string
  readonly hint: string
  readonly action: string
  readonly field: Form.Field<string>
  readonly busy: Reactive.Reactive<boolean>
  readonly onSubmit: Action
}) => (
  <form aria-label={props.label} onSubmit={Events.prevent(props.onSubmit)}>
    <TextField
      id={props.id}
      label={props.label}
      hint={props.hint}
      type="text"
      field={props.field}
    />
    <SubmitButton label={props.action} busy={props.busy} />
  </form>
)

export const EmptyPageView = () => (
  <section>
    <h1>Agents</h1>
    <p>Pick an agent from the list to see what it is doing.</p>
  </section>
)

export const MissingPageView = ({ path }: { readonly path: string }) => (
  <section>
    <h1>Nothing here</h1>
    <p role="alert">There is no page at {path}.</p>
  </section>
)

export const AgentLoadingView = ({ id }: { readonly id: string }) => (
  <p role="status">Loading agent {id}</p>
)

export const AgentMissingView = ({ error }: { readonly error: { readonly message: string } }) => (
  <section>
    <h1>Agent not found</h1>
    <p role="alert">{error.message}</p>
  </section>
)

export const MoveFormView = (props: {
  readonly choice: Element
  readonly busy: Reactive.Reactive<boolean>
  readonly onSubmit: Action
}) => (
  <form aria-label="Move to a project" onSubmit={Events.prevent(props.onSubmit)}>
    {props.choice}
    <SubmitButton label="Move agent" busy={props.busy} />
  </form>
)
