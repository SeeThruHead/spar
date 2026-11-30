import { describe, expect, it } from "@effect/vitest"
import { Popover } from "@spar/ui/headless"
import { Effect, pipe } from "effect"
import { Props, View } from "spar"
import * as Testing from "spar/testing"
import { make } from "../src/index.ts"

type Style = ReadonlyArray<string>

const { css } = make<Style>({
  Style: { mergeAll: (styles) => [...styles].flat(), use: (style) => style.join(" ") },
  Sheet: { insert: () => undefined, styleTag: () => "" },
})

const Panel = pipe(
  Effect.fn("Panel")(
    function* ({ popover }: { readonly popover: Popover.Popover }) {
      return { popup: yield* Popover.popup(popover, { label: "Notes" }) }
    },
    Effect.map(({ popup }) => (
      <aside use={popup} class={css(["raised"], ["pad"])}>
        Kept for later
      </aside>
    )),
    Props.of({ popover: Popover.Popover }),
  ),
  View.portal,
)

const Notes = Effect.fn("Notes")(
  function* () {
    const popover = yield* Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button use={props.popover.trigger} class={css(["pad"], props.open && ["pressed"])}>
          Notes
        </button>
        {props.open ? <Panel popover={props.popover} /> : null}
      </main>
    )),
  ),
)

describe("Pleat on the kit's headless parts", () => {
  it.live("styles an app's own elements, by what the parts know, with no stylesheet", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Notes)

      const notes = yield* Testing.find("button", "Notes")

      expect(notes.className).toBe("pad")
      yield* Testing.click("button", "Notes")

      const panel = yield* Testing.find("dialog", "Notes")

      expect(panel.className).toBe("raised pad")
      yield* Testing.eventually(() => expect(notes.className).toBe("pad pressed"))
      expect(notes.getAttribute("data-state")).toBe("open")
      expect(document.styleSheets.length).toBe(0)
    }),
  )
})
