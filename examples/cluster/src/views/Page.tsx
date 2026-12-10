import { Effect } from "effect"
import { AlchemyCounter } from "../alchemy/AlchemyCounter.tsx"
import { CartPanel } from "./CartPanel.tsx"
import { CounterCard } from "./CounterCard.tsx"
import { NewTodo } from "./NewTodo.tsx"
import { TodoPanel } from "./TodoPanel.tsx"

export const Page = Effect.fn("Page")(() =>
  Effect.sync(() => (
    <main>
      <h1>Spar on browser-entity</h1>
      <section aria-label="Counters">
        <h2>Counters (component entities, one per id)</h2>
        <CounterCard id="a" />
        <CounterCard id="b" />
      </section>
      <section aria-label="Alchemy counter">
        <h2>Alchemy counter (an aggregate, as a store or as an entity)</h2>
        <AlchemyCounter id="a" />
      </section>
      <CartPanel id="me" />
      <NewTodo />
      <section aria-label="Queries">
        <h2>Queries (one entity per argument)</h2>
        <TodoPanel filter="all" label="All todos" />
        <TodoPanel filter="all" label="All todos again" />
        <TodoPanel filter="open" label="Open todos" />
      </section>
    </main>
  )),
)
