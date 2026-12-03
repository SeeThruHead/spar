import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { OwnAvatar, OwnCard } from "./NamedKit.tsx"

describe("naming headless parts", () => {
  it.live("a preview card given a label is a dialog by that name, and takes no focus", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnCard)

      const link = yield* Testing.find("link", "Spar")

      yield* Effect.sync(() => fireEvent.pointerEnter(link))

      const card = yield* Testing.find("dialog", "About Spar")

      expect(card.textContent).toBe("A UI framework")
      expect(document.activeElement).toBe(document.body)
    }),
  )

  it.live(
    "an avatar named by its image has a plain root, and no image once the picture fails",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(OwnAvatar)

        const picture = yield* Testing.find("img", "Grace Hopper")
        const root = screen.getByTestId("avatar")

        expect([root.getAttribute("role"), root.getAttribute("aria-label")]).toEqual([null, null])
        expect(screen.getAllByRole("img")).toEqual([picture])

        yield* Effect.sync(() => fireEvent.error(picture))
        yield* Testing.eventually(() => expect(screen.queryByRole("img")).toBeNull())
        expect(root.textContent).toBe("GH")
      }),
  )
})
