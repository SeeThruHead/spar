import { describe, expect, it } from "@effect/vitest"
import { Style, When } from "@pleat/core"
import { Popover as Behaviour } from "@spar/ui/headless"
import { Effect } from "effect"
import { Renderer, Server, View } from "spar"
import { Button, Popover, css, styleTag } from "../src/index.ts"

const Notes = Effect.fn("Notes")(
  function* () {
    const popover = yield* Behaviour.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <button
        use={props.popover.trigger}
        class={css(Popover.trigger, props.open && Button.primary)}
      >
        Notes
      </button>
    )),
  ),
)

describe("the kit's look in Pleat, on its headless parts", () => {
  it.live("is the class of an app's own element, beside what the part gives it", () =>
    Effect.gen(function* () {
      const html = yield* Server.renderToString(Notes, { layer: Renderer.html })

      expect(html).toContain(`class="${Style.use(Popover.trigger)}"`)
      expect(html).toContain('data-state="closed"')
    }),
  )

  it.live("sends only the rules a page uses, with the theme's variables for light and dark", () =>
    Effect.gen(function* () {
      const tag = styleTag(yield* Server.render(Notes, { layer: Renderer.html }))

      expect(tag).toContain("#3d5afe")
      expect(tag).toContain("prefers-color-scheme: dark")
      expect(tag).toContain("font-weight")
      expect(tag).not.toContain("box-shadow:")
    }),
  )

  it("lets a later style win, and an app's own win over both", () => {
    const own = Style.make({ color: "hotpink" })
    const all = Style.mergeAll([Popover.trigger, Button.primary, Button.danger, own])
    const colours = Style.declarations(all).filter(({ property }) => property === "color")

    expect(colours.map(({ value }) => value)).toEqual(["hotpink"])
    expect(When.isAlways(When.always)).toBe(true)
  })
})
