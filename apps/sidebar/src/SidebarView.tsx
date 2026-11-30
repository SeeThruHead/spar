import { Events } from "spar"
import type { Action, Form } from "spar"
import { Select, SubmitButton, TextField } from "@spar/ui"

export const NameFormView = (props: {
  readonly id: string
  readonly label: string
  readonly hint: string
  readonly action: string
  readonly field: Form.Field<string>
  readonly busy: boolean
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
  readonly field: Form.Field<string>
  readonly options: ReadonlyArray<{ readonly value: string; readonly label: string }>
  readonly busy: boolean
  readonly onSubmit: Action
}) => (
  <form aria-label="Move to a project" onSubmit={Events.prevent(props.onSubmit)}>
    <Select id="agent-project" label="Project" field={props.field} options={props.options} />
    <SubmitButton label="Move agent" busy={props.busy} />
  </form>
)
