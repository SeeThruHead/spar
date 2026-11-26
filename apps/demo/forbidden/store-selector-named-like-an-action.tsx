import { Schema } from "effect"
import { Store, compose, withStore } from "spar"

const State = Schema.Struct({ added: Schema.Finite })

type State = typeof State.Type

export class Tally extends Store.Tag<Tally>()("forbidden/ClashingTally", {
  state: State,
  initialState: { added: 0 },
  actions: {
    added: Store.action(Schema.Void, (state: State): State => ({ added: state.added + 1 })),
  },
  selectors: {
    added: Store.selector(Schema.Finite, (state: State) => state.added),
  },
}) {}

export const TallyView = compose(withStore(Tally))((props) => <p>{props.added}</p>)
