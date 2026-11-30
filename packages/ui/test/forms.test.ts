import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option, Schema } from "effect"
import * as Testing from "spar/testing"
import { allAfter } from "../src/headless/CheckboxGroup.ts"
import { parsed, patternOf, textOf } from "../src/headless/DateField.ts"
import { codeIn } from "../src/headless/OTPField.ts"
import { Born, City, Code, Measures, Named, Signup, Toppings } from "./FormsKit.tsx"

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const keyOn = (element: HTMLElement, key: string) =>
  Effect.sync(() => fireEvent.keyDown(element, { key }))

const boxes = () =>
  screen.getAllByRole("checkbox").map((box) => {
    return Reflect.get(box, "indeterminate") === true ? "some" : String(Reflect.get(box, "checked"))
  })

describe("a meter and a separator", () => {
  it.live("say what they measure, between their ends, and which way they run", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Measures)

      const meter = yield* Testing.find("meter", "Disk")
      const seen = () => [
        meter.getAttribute("aria-valuenow"),
        meter.getAttribute("aria-valuetext"),
        meter.querySelector<HTMLElement>(".spar-progress-bar")?.style.inlineSize,
      ]

      expect(seen()).toEqual(["30", "30 GB", "50%"])
      expect([meter.getAttribute("aria-valuemin"), meter.getAttribute("aria-valuemax")]).toEqual([
        "10",
        "50",
      ])
      yield* Testing.click("button", "Fill")
      yield* Testing.eventually(() => expect(seen()).toEqual(["50", "900 GB", "100%"]))
      expect(
        screen.getAllByRole("separator").map((line) => line.getAttribute("aria-orientation")),
      ).toEqual(["horizontal", "vertical"])
    }),
  )
})

describe("a field, an input and a fieldset", () => {
  it.live("name the control, describe it, and say its problem", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Named)

      const input = yield* Testing.find("textbox", "Name")

      expect(input.getAttribute("aria-describedby")).toBe("name-hint name-problem")
      expect(document.querySelector("#name-hint")?.textContent).toBe("As it should appear")
      expect([input.getAttribute("name"), input.getAttribute("placeholder")]).toEqual([
        "who",
        "Ada",
      ])
      expect(input.getAttribute("aria-invalid")).toBe("false")
      yield* Testing.fill("textbox", "Name", "x")
      yield* Testing.findText("Longer than that")
      expect(input.getAttribute("aria-invalid")).toBe("true")
      yield* says("Typed", "x")
    }),
  )

  it.live("are all disabled by the fieldset around them", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Named)

      const group = yield* Testing.find("group", "You")

      expect(group).toHaveProperty("disabled", false)
      yield* Testing.click("button", "Lock")
      yield* Testing.eventually(() => expect(group).toHaveProperty("disabled", true))
    }),
  )
})

const focusedId = (id: string) =>
  Testing.eventually(() => expect(document.activeElement?.id).toBe(id))

describe("a form's root", () => {
  it.live(
    "puts focus on the first control with a problem, at once and when the server answers",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(Signup)

        const form = yield* Testing.find("form", "Sign up")

        expect(form).toHaveProperty("noValidate", true)
        expect(fireEvent.submit(form)).toBe(false)
        yield* focusedId("email")
        yield* Testing.fill("textbox", "Email", "a@b.c")
        yield* Effect.sync(() => fireEvent.submit(form))
        yield* focusedId("city")
        yield* Testing.fill("textbox", "City", "Atlantis")

        const email = yield* Testing.find("textbox", "Email")

        yield* Effect.sync(() => email.focus())
        yield* Effect.sync(() => fireEvent.submit(form))
        yield* Testing.findText("Not found")
        yield* focusedId("city")
        yield* says("Saved", "nothing")
        yield* Testing.fill("textbox", "City", "Paris")
        yield* Effect.sync(() => email.focus())
        yield* Effect.sync(() => fireEvent.submit(form))
        yield* says("Saved", "saved")
        expect(document.activeElement).toBe(email)
      }),
  )
})

describe("a checkbox group", () => {
  it.live("ticks each, and all of them, and brings back what was ticked before all", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Toppings)
      yield* Testing.find("group", "Toppings")
      expect(boxes()).toEqual(["some", "false", "true", "false", "false"])
      expect(
        screen.getByRole("checkbox", { name: "Everything" }).getAttribute("aria-controls"),
      ).toBe("toppings-a toppings-b toppings-c")
      yield* Testing.click("checkbox", "Caper")
      yield* says("Picked", "b c")
      yield* Testing.click("checkbox", "Everything")
      yield* says("Picked", "a b c")
      yield* Testing.eventually(() =>
        expect(boxes()).toEqual(["true", "true", "true", "true", "false"]),
      )
      yield* Testing.click("checkbox", "Everything")
      yield* says("Picked", "")
      yield* Testing.click("checkbox", "Everything")
      yield* says("Picked", "b c")
      yield* Testing.click("checkbox", "Basil")
      yield* says("Picked", "c")
      yield* Testing.find("group", "Plain")
    }),
  )

  it("goes to all when there is nothing kept to bring back", () => {
    expect(allAfter([], ["a", "b"], [])).toEqual(["a", "b"])
    expect(allAfter([], ["a", "b"], ["a", "b"])).toEqual(["a", "b"])
    expect(allAfter([], ["a", "b"], ["b"])).toEqual(["b"])
    expect(allAfter(["a"], ["a", "b"], ["b"])).toEqual(["a", "b"])
    expect(allAfter(["a", "b"], ["a", "b"], ["b"])).toEqual([])
  })
})

const shown = () => slots("code").map((slot) => slot.textContent)

const here = () => slots("code").findIndex((slot) => slot.classList.contains("spar-otp-here"))

const slots = (id: string) => [
  ...(document.querySelector(`#${id}`)?.parentElement?.querySelectorAll(".spar-otp-slot") ?? []),
]

describe("a one-time code field", () => {
  it("keeps only what a code can hold, up to its length", () => {
    expect(codeIn("12-34 56", "digits", 4)).toBe("1234")
    expect(codeIn("ab", "digits", 4)).toBe("")
    expect(codeIn("a-1é", "letters", 4)).toBe("a1")
  })

  it.live(
    "fills its slots as it is typed, refuses what is not a digit, and says when it is done",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(Code)

        const input = yield* Testing.find("textbox", "Code")

        expect([input.getAttribute("autocomplete"), input.getAttribute("name")]).toEqual([
          "one-time-code",
          "otp",
        ])
        expect([shown(), here()]).toEqual([["", "", "", ""], -1])
        yield* Effect.sync(() => fireEvent.focus(input))
        yield* Testing.eventually(() => expect(here()).toBe(0))
        yield* Testing.fill("textbox", "Code", "12")
        yield* Testing.eventually(() => expect(shown()).toEqual(["1", "2", "", ""]))
        expect(here()).toBe(2)
        yield* Testing.fill("textbox", "Code", "12x")
        yield* Testing.eventually(() => expect(input).toHaveProperty("value", "12"))
        yield* Testing.findText("2 of 4 characters")
        yield* says("Done", "")
        yield* Testing.fill("textbox", "Code", "12345")
        yield* Testing.eventually(() => expect(input).toHaveProperty("value", "1234"))
        yield* says("Done", "1234")
        expect(here()).toBe(3)
        yield* Effect.sync(() => fireEvent.blur(input))
        yield* Testing.eventually(() => expect(here()).toBe(-1))
      }),
  )

  it.live("takes a pasted code whole, without what is between its digits", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Code)

      const input = yield* Testing.find("textbox", "Code")

      expect(fireEvent.paste(input, { clipboardData: { getData: () => " 98-76 " } })).toBe(false)
      yield* Testing.eventually(() => expect(input).toHaveProperty("value", "9876"))
      yield* says("Done", "9876")
      yield* Effect.sync(() => fireEvent.paste(input))
      yield* Testing.eventually(() => expect(input).toHaveProperty("value", ""))
    }),
  )
})

const days = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 40_000 }))

const dayAfter = (count: number): string =>
  Option.getOrElse(
    parsed(
      new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" }).format(count * 86_400_000),
      "en-GB",
    ),
    () => "",
  )

describe("a date field", () => {
  it("reads a date in its locale's order, or as it is stored, and only a real one", () => {
    expect([patternOf("en-GB"), patternOf("en-US"), patternOf("de-DE")]).toEqual([
      "dd/mm/yyyy",
      "mm/dd/yyyy",
      "dd.mm.yyyy",
    ])
    expect(parsed("3/2/2026", "en-GB")).toEqual(Option.some("2026-02-03"))
    expect(parsed("3/2/2026", "en-US")).toEqual(Option.some("2026-03-02"))
    expect(parsed(" 3. 2. 2026 ", "de-DE")).toEqual(Option.some("2026-02-03"))
    expect(parsed("2026-02-03", "en-US")).toEqual(Option.some("2026-02-03"))
    expect(parsed("", "en-GB")).toEqual(Option.some(""))
    expect(
      ["31/02/2026", "1/2", "1/2/3/4", "1 feb 2026", "2026-02-30", "1/2/26", "x"].filter((text) =>
        Option.isSome(parsed(text, "en-GB")),
      ),
    ).toEqual([])
    expect(textOf("", "en-GB")).toBe("")
  })

  it.prop(
    "reads back what it shows, in any of these locales",
    [days, Schema.Literals(["en-GB", "en-US", "de-DE", "sv-SE", "ja-JP", "hu-HU"])],
    ([count, locale]) => {
      const iso = dayAfter(count)

      expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(parsed(textOf(iso, locale), locale)).toEqual(Option.some(iso))
    },
  )

  it.live("keeps a date when it is left or Enter is pressed, and says what it cannot read", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Born)

      const input = yield* Testing.find("textbox", "Born")
      const hidden = document.querySelector<HTMLInputElement>('input[name="born"]')

      expect(input).toHaveProperty("value", "30/11/2026")
      yield* Effect.sync(() => fireEvent.blur(input))
      yield* Testing.fill("textbox", "Born", "1/2/2026")
      yield* says("Kept", "[2026-11-30]")
      expect(fireEvent.keyDown(input, { key: "a" })).toBe(true)
      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false)
      yield* says("Kept", "[2026-02-01]")
      yield* Testing.eventually(() => expect(input).toHaveProperty("value", "01/02/2026"))
      expect(hidden?.value).toBe("2026-02-01")
      yield* Testing.fill("textbox", "Born", "31/02/2026")
      yield* Effect.sync(() => fireEvent.blur(input))
      yield* Testing.findText("Write the date as dd/mm/yyyy")
      expect(input.getAttribute("aria-invalid")).toBe("true")
      expect(input).toHaveProperty("value", "31/02/2026")
      yield* says("Kept", "[2026-02-01]")
      yield* Testing.fill("textbox", "Born", "")
      yield* Effect.sync(() => fireEvent.blur(input))
      yield* says("Kept", "[]")
      yield* Testing.eventually(() => expect(input.getAttribute("aria-invalid")).toBe("false"))
      yield* Testing.click("button", "Next year")
      yield* Testing.eventually(() => expect(input).toHaveProperty("value", "02/01/2027"))
    }),
  )
})

const options = () => screen.queryAllByRole("option").map((option) => option.textContent)

describe("an autocomplete", () => {
  it.live("suggests as it is typed in, keeps what was typed, and takes a suggestion", () =>
    Effect.gen(function* () {
      yield* Testing.mount(City)

      const input = yield* Testing.find("combobox", "City")

      yield* Testing.fill("combobox", "City", "par")
      yield* Testing.eventually(() => expect(options()).toEqual(["Paris", "Parma"]))
      expect(input.getAttribute("aria-expanded")).toBe("true")
      expect(input.getAttribute("aria-activedescendant")).toBeNull()
      yield* keyOn(input, "Enter")
      yield* Testing.gone("listbox")
      yield* says("Chosen", "par")
      yield* keyOn(input, "ArrowDown")
      yield* keyOn(input, "ArrowDown")
      yield* Testing.eventually(() =>
        expect(input.getAttribute("aria-activedescendant")).toBe(
          screen.getByRole("option", { name: "Parma" }).id,
        ),
      )
      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false)
      yield* says("Chosen", "Parma")
      yield* Testing.gone("listbox")
      yield* Testing.fill("combobox", "City", "pra")
      yield* Testing.click("option", "Prague")
      yield* says("Chosen", "Prague")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(input))
    }),
  )

  it.live("closes on Escape, and has no list when nothing matches", () =>
    Effect.gen(function* () {
      yield* Testing.mount(City)

      const input = yield* Testing.find("combobox", "City")

      expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true)
      yield* Testing.fill("combobox", "City", "p")
      yield* Testing.find("listbox", "City")
      expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false)
      yield* Testing.gone("listbox")
      yield* Testing.fill("combobox", "City", "zzz")
      yield* Effect.sleep("10 millis")
      expect(options()).toEqual([])
      expect(input.getAttribute("aria-expanded")).toBe("false")
      yield* says("Chosen", "zzz")
    }),
  )
})
