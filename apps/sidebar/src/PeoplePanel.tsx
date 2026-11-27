import { Effect, Option, Schema, pipe } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component, Props, Reactive } from "spar"
import { User } from "./api.ts"
import { PeopleStore, UsersQuery, exportCsv } from "./People.ts"

const statusOf = <A, E>(result: AsyncResult.AsyncResult<A, E>): string =>
  result.waiting
    ? "Loading"
    : AsyncResult.match(result, {
        onInitial: () => "Waiting",
        onFailure: () => "Could not load",
        onSuccess: () => "Loaded",
      })

const exporting = Effect.fnUntraced(function* () {
  const services = yield* Effect.context<PeopleStore | UsersQuery>()

  return { onExport: Effect.provideContext(exportCsv(), services) }
})

const Person = Component.make(
  {
    user: Props.Reactive(User),
    id: Schema.String,
    picked: Props.Reactive(Schema.Boolean),
    onToggle: Props.Action,
  },
  function Person({ user, id, picked, onToggle }) {
    return (
      <tr data-selected={picked}>
        <td>
          <input type="checkbox" id={`person-${id}`} checked={picked} onChange={onToggle} />
        </td>
        <td>
          <label for={`person-${id}`}>{Reactive.map(user, (now) => now.name)}</label>
        </td>
        <td>{Reactive.map(user, (now) => now.email)}</td>
      </tr>
    )
  },
)

const PeoplePanel = Component.make(
  {},
  function* PeoplePanel() {
    const users = yield* UsersQuery.ask()
    const people = yield* PeopleStore
    const rows = yield* pipe(
      Reactive.map(users.result, (result) => Option.getOrElse(AsyncResult.value(result), () => [])),
      Reactive.mapBy(
        (user: User) => String(user.id),
        Person,
        (user, id) => ({
          user,
          id,
          picked: Reactive.map(people.select.selected, (all) => all.includes(Number(id))),
          onToggle: people.commands.toggled(Number(id)),
        }),
      ),
    )

    return {
      users,
      rows,
      count: Reactive.map(people.select.selected, (selected) => `${selected.length} selected`),
      csv: people.select.csv,
      download: people.select.download,
      problem: people.select.problem,
      ...(yield* exporting()),
    }
  },
  (props) => (
    <section class="people" aria-label="People">
      <h2>People</h2>
      <p>
        <output aria-label="People status">{Reactive.map(props.users.result, statusOf)}</output>,{" "}
        <output aria-label="People selected">{props.count}</output>
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Pick</th>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
          </tr>
        </thead>
        <tbody>{props.rows}</tbody>
      </table>
      <p>
        <button type="button" class="spar-button" onClick={props.onExport}>
          Export CSV
        </button>{" "}
        <button type="button" class="spar-button spar-quiet" onClick={props.users.refetch}>
          Load again
        </button>
      </p>
      <p>
        <output aria-label="Export problem">{props.problem}</output>
      </p>
      <output class="csv" aria-label="Exported CSV">
        {props.csv}
      </output>
      <p>
        <a href={props.download} download="people.csv">
          Download people.csv
        </a>
      </p>
    </section>
  ),
)

export const People = UsersQuery.beside(PeopleStore.with(PeoplePanel))
