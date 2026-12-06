import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const food: ReadonlyArray<Headless.Tree.Node> = [
  {
    value: "fruit",
    label: "Fruit",
    children: [
      { value: "apple", label: "Apple" },
      { value: "pear", label: "Pear" },
    ],
  },
  { value: "roots", label: "Roots", children: [{ value: "carrot", label: "Carrot" }] },
  { value: "grain", label: "Grain" },
]

type Tree = Effect.Success<ReturnType<typeof Headless.Tree.make>>

const drawn = (tree: Tree) => ({
  root: tree.root,
  rows: tree.rows.map((row) => ({ ...row, hidden: Reactive.map(row.shown, (is) => !is) })),
})

const TreeView = View.of((props: { readonly tree: ReturnType<typeof drawn> }) => (
  <ul use={props.tree.root}>
    {props.tree.rows.map((row) => (
      <li key={row.key} use={row.item} hidden={row.hidden}>
        <span use={row.label}>{row.text}</span>
        <ul use={row.group} />
      </li>
    ))}
  </ul>
))

export const Trees = Effect.fn("Trees")(
  function* () {
    const open = yield* UiState.make("open", Schema.Array(Schema.String), [])
    const picked = yield* UiState.make("picked", Schema.Array(Schema.String), [])
    const plain = yield* Headless.Tree.make({
      label: "Food",
      data: food,
      expanded: null,
      selected: null,
      selectOnClick: true,
    })
    const pantry = yield* Headless.Tree.make({
      label: "Pantry",
      data: food,
      expanded: { value: open, onAsk: (next) => UiState.set(open, next) },
      selected: { value: picked, onAsk: (next) => UiState.set(picked, next) },
      multiple: true,
      selectOnClick: true,
      expandOnClick: false,
      expandOnSpace: false,
    })

    const shelf = yield* Headless.Tree.make({
      label: "Shelf",
      data: [
        { value: "salt", label: "Salt" },
        { value: "oil", label: "Oil" },
      ],
      expanded: null,
      selected: null,
      multiple: true,
      allowRangeSelection: false,
    })

    return {
      food: drawn(plain),
      pantry: drawn(pantry),
      shelf: drawn(shelf),
      picked: Reactive.map(pantry.selected, (now) => now.join(" ")),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <TreeView tree={props.food} />
        <TreeView tree={props.pantry} />
        <TreeView tree={props.shelf} />
        <output aria-label="Picked">{props.picked}</output>
      </main>
    )),
  ),
)
