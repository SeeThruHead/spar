import { Schema } from "effect"
import { Component, Events, Form, Props, Reactive, Router } from "spar"
import { Button, SubmitButton, TextField } from "@spar/ui"
import { countsOf } from "./domain.ts"
import { Agent, Section } from "./domain.ts"

export const AgentRowView = Component.make(
  {
    id: Schema.String,
    agent: Props.Reactive(Agent),
    lifted: Props.Reactive(Schema.Boolean),
    onLift: Props.Handler("dragstart"),
    onRest: Props.Action,
    link: Router.Link,
    menu: Props.Element,
  },
  function AgentRowView({ id, agent, lifted, onLift, onRest, link, menu }) {
    return (
      <li
        class={{ agent: true, lifted }}
        draggable={true}
        data-agent={id}
        data-status={Reactive.map(agent, (now) => now.status)}
        onDragstart={onLift}
        onDragend={onRest}
      >
        <a
          href={link.href}
          onClick={link.onClick}
          onPointerenter={link.onIntent}
          onFocus={link.onIntent}
        >
          <span class="agent-name">{Reactive.map(agent, (now) => now.name)}</span>
          <span class="agent-status">{Reactive.map(agent, (now) => now.status)}</span>
          <span class="agent-tags">{Reactive.map(agent, (now) => now.tags.join(", "))}</span>
        </a>
        {menu}
      </li>
    )
  },
)

const fixed = (section: Reactive.Reactive<Section>) => Reactive.map(section, (now) => !now.movable)

export const SectionView = Component.make(
  {
    section: Props.Reactive(Section),
    rows: Props.Element,
    over: Props.Reactive(Schema.Boolean),
    onToggle: Props.Action,
    onLift: Props.Handler("dragstart"),
    onRest: Props.Action,
    onOver: Props.Handler("dragstart"),
    onDrop: Props.Handler("dragstart"),
    onUp: Props.Action,
    onDown: Props.Action,
  },
  function SectionView(props) {
    return (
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
  },
)

export const SidebarView = Component.make(
  {
    filter: Props.State(Schema.String),
    onFilter: Props.Handler("input", "input"),
    waiting: Props.Reactive(Schema.Finite),
    unsent: Props.Reactive(Schema.Finite),
    online: Props.Reactive(Schema.String),
    idle: Props.Reactive(Schema.Boolean),
    sections: Props.Element,
    onStart: Props.Action,
    onAddProject: Props.Action,
    dialogs: Schema.Array(Props.Element),
  },
  function SidebarView(props) {
    return (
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
          <Button
            label="Start an agent"
            tone="primary"
            disabled={props.idle}
            onPress={props.onStart}
          />
          <Button
            label="New project"
            tone="quiet"
            disabled={props.idle}
            onPress={props.onAddProject}
          />
        </div>
        {props.sections}
        {props.dialogs}
      </nav>
    )
  },
)

export const NameFormView = Component.make(
  {
    id: Schema.String,
    label: Schema.String,
    hint: Schema.String,
    action: Schema.String,
    field: Form.Field(Schema.String),
    busy: Props.Reactive(Schema.Boolean),
    onSubmit: Props.Action,
  },
  function NameFormView(props) {
    return (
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
  },
)

export const EmptyPageView = Component.make({}, function EmptyPageView() {
  return (
    <section>
      <h1>Agents</h1>
      <p>Pick an agent from the list to see what it is doing.</p>
    </section>
  )
})

export const MissingPageView = Component.make(
  { path: Schema.String },
  function MissingPageView({ path }) {
    return (
      <section>
        <h1>Nothing here</h1>
        <p role="alert">There is no page at {path}.</p>
      </section>
    )
  },
)

export const AgentLoadingView = Component.make(
  { id: Schema.String },
  function AgentLoadingView({ id }) {
    return <p role="status">Loading agent {id}</p>
  },
)

const Missing = Schema.TaggedStruct("AgentNotFound", { message: Schema.String })

export const AgentMissingView = Component.make(
  { error: Missing },
  function AgentMissingView({ error }) {
    return (
      <section>
        <h1>Agent not found</h1>
        <p role="alert">{error.message}</p>
      </section>
    )
  },
)

export const MoveFormView = Component.make(
  { choice: Props.Element, busy: Props.Reactive(Schema.Boolean), onSubmit: Props.Action },
  function MoveFormView({ choice, busy, onSubmit }) {
    return (
      <form aria-label="Move to a project" onSubmit={Events.prevent(onSubmit)}>
        {choice}
        <SubmitButton label="Move agent" busy={busy} />
      </form>
    )
  },
)
