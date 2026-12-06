import { Effect, pipe } from "effect"
import { Handle, Part, Props, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const Search = pipe(
  Effect.fn("Search")(
    function* ({ dialog }: { readonly dialog: Headless.Dialog.Dialog }) {
      const search = yield* Handle.make
      const popup = yield* Headless.Dialog.popup({
        id: "search",
        onClose: dialog.onClose,
        initialFocus: search,
      })

      return { popup, field: Part.make({ ref: search, "aria-label": "Search" }) }
    },
    Effect.map(
      View.of(({ popup, field }) => (
        <div use={popup.backdrop}>
          <article use={popup.part}>
            <h3 use={popup.title}>Spotlight</h3>
            <input use={field} />
          </article>
        </div>
      )),
    ),
    Props.of({ dialog: Headless.Dialog.Dialog }),
  ),
  View.portal,
)

export const Spotlight = Effect.fn("Spotlight")(
  function* () {
    const dialog = yield* Headless.Dialog.make({ open: null })

    return { dialog, open: dialog.open }
  },
  Effect.map(
    View.of((props) => (
      <p>
        <button use={props.dialog.trigger}>Open</button>
        {props.open ? <Search dialog={props.dialog} /> : null}
      </p>
    )),
  ),
)
