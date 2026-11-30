import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { View } from "spar"
import type { User } from "./api.ts"
import { PeopleStore, UsersQuery, exportCsv } from "./People.ts"

const statusOf = <A, E>(result: AsyncResult.AsyncResult<A, E>): string =>
  result.waiting
    ? "Loading"
    : AsyncResult.match(result, {
        onInitial: () => "Waiting",
        onFailure: () => "Could not load",
        onSuccess: () => "Loaded",
      })

const peopleIn = <E,>(
  result: AsyncResult.AsyncResult<ReadonlyArray<User>, E>,
): ReadonlyArray<User> => Option.getOrElse(AsyncResult.value(result), () => [])

const exporting = Effect.fnUntraced(function* () {
  const services = yield* Effect.context<PeopleStore | UsersQuery>()

  return { onExport: Effect.provideContext(exportCsv(), services) }
})

const PeoplePanel = Effect.fn("PeoplePanel")(
  function* () {
    const users = yield* UsersQuery.ask()
    const people = yield* PeopleStore

    return {
      users: users.result,
      refetch: users.refetch,
      selected: people.select.selected,
      onToggle: people.commands.toggled,
      csv: people.select.csv,
      download: people.select.download,
      problem: people.select.problem,
      ...(yield* exporting()),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="people" aria-label="People">
        <h2>People</h2>
        <p>
          <output aria-label="People status">{statusOf(props.users)}</output>,{" "}
          <output aria-label="People selected">{`${props.selected.length} selected`}</output>
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Pick</th>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
            </tr>
          </thead>
          <tbody>
            {peopleIn(props.users).map((user) => (
              <tr key={user.id} data-selected={props.selected.includes(user.id)}>
                <td>
                  <input
                    type="checkbox"
                    id={`person-${user.id}`}
                    checked={props.selected.includes(user.id)}
                    onChange={() => props.onToggle(user.id)}
                  />
                </td>
                <td>
                  <label for={`person-${user.id}`}>{user.name}</label>
                </td>
                <td>{user.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <button type="button" class="spar-button" onClick={props.onExport}>
            Export CSV
          </button>{" "}
          <button type="button" class="spar-button spar-quiet" onClick={props.refetch}>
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
    )),
  ),
)

export const People = UsersQuery.beside(PeopleStore.with(PeoplePanel))
