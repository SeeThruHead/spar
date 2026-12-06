import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import { rangeText } from "../src/headless/DateRangePicker.ts"
import { isAccepted } from "../src/headless/FileDrop.ts"
import { among, spanning, toggled } from "../src/headless/picked.ts"
import { ordered } from "../src/headless/RangeCalendar.ts"
import { cellOf, sortAfter, sorted } from "../src/Table.tsx"
import { firstAt, shownFrom } from "../src/headless/VirtualList.ts"
import { Places, Stay, Stock, Upload, UploadOne } from "./DataKit.tsx"

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const rows = () => [...document.querySelectorAll(".spar-virtual li")]

const ends = () => [rows().at(0)?.textContent, rows().at(-1)?.textContent]

const scrolled = (node: HTMLElement, top: number) =>
  Effect.sync(() => {
    Reflect.set(node, "scrollTop", top)
    fireEvent.scroll(node)
  })

const lengths = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 400 }))

describe("a virtual list", () => {
  it.prop(
    "draws every row that can be seen, in a window that does not grow with the list",
    [
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 5000 })),
      lengths,
      lengths,
      Schema.Int,
    ],
    ([count, height, rowHeight, at]) => {
      const most = Math.max(count * rowHeight - height, 0)
      const top = Math.min(Math.abs(at) % 1_000_000, most)
      const { start, end } = shownFrom(firstAt(top, rowHeight), count, height, rowHeight)
      const firstSeen = Math.floor(top / rowHeight)
      const lastSeen = Math.min(Math.ceil((top + height) / rowHeight), count)

      expect(start).toBeGreaterThanOrEqual(0)
      expect(end).toBeLessThanOrEqual(count)
      expect(start).toBeLessThanOrEqual(Math.min(firstSeen, count))
      expect(end).toBeGreaterThanOrEqual(lastSeen)
      expect(end - start).toBeLessThanOrEqual(Math.ceil(height / rowHeight) + 30)
    },
  )

  it("is at the start when pulled past it", () => {
    expect(firstAt(-50, 20)).toBe(0)
  })

  it.live("draws some of many rows, the rest as the list is scrolled, and says their places", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Places)

      const list = yield* Testing.find("region", "Places")

      yield* Testing.eventually(() => expect(ends()).toEqual(["Place 1", "Place 40"]))
      expect(list.getAttribute("tabindex")).toBe("0")
      expect(list.style.blockSize).toBe("200px")
      expect(rows().at(0)?.getAttribute("aria-posinset")).toBe("1")
      expect(rows().at(0)?.getAttribute("aria-setsize")).toBe("1000")

      const twelfth = rows().at(11)

      yield* scrolled(list, 5)
      yield* scrolled(list, 400)
      yield* Testing.eventually(() => expect(ends()).toEqual(["Place 11", "Place 50"]))
      expect(rows().at(1)).toBe(twelfth)
      expect(rows().at(0)?.getAttribute("aria-posinset")).toBe("11")
      yield* scrolled(list, 19_800)
      yield* Testing.eventually(() => expect(ends()).toEqual(["Place 961", "Place 1000"]))
    }),
  )

  it.live("follows a list that becomes short, and one that becomes empty", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Places)

      const list = yield* Testing.find("region", "Places")

      yield* scrolled(list, 19_800)
      yield* Testing.eventually(() => expect(ends()).toEqual(["Place 961", "Place 1000"]))
      yield* Testing.click("button", "Few")
      yield* Testing.eventually(() => expect(ends()).toEqual(["Place 1", "Place 3"]))
      expect(rows().at(2)?.getAttribute("aria-setsize")).toBe("3")
      yield* Testing.click("button", "None")
      yield* Testing.eventually(() => expect(rows()).toEqual([]))
    }),
  )
})

const columns = [
  { id: "name", title: "Name", kind: "text" },
  { id: "count", title: "Count", kind: "number" },
] as const

const stocked = (name: string, count: string) => ({ id: name, cells: { name, count } })

const cells = () =>
  [...document.querySelectorAll("tbody tr")].map((row) =>
    [...row.querySelectorAll("td")].map((cell) => cell.textContent).join(" "),
  )

const sorts = () =>
  [...document.querySelectorAll("th")].map((head) => head.getAttribute("aria-sort"))

describe("a table", () => {
  it("sorts text by letters and numbers by size, and leaves what it cannot sort alone", () => {
    const given = [stocked("b", "10"), stocked("A", "9"), stocked("c", "-1")]
    const names = (column: string, isDown: boolean) =>
      sorted(given, columns, { column, isDown }).map(({ id }) => id)

    expect(names("name", false)).toEqual(["A", "b", "c"])
    expect(names("name", true)).toEqual(["c", "b", "A"])
    expect(names("count", false)).toEqual(["c", "A", "b"])
    expect(names("count", true)).toEqual(["b", "A", "c"])
    expect(names("other", true)).toEqual(["b", "A", "c"])
    expect(cellOf({ id: "a", cells: {} }, columns[0])).toBe("")
  })

  it("goes up, then down, then back as it was, and starts again on another column", () => {
    const up = sortAfter({ column: "", isDown: false }, "name")
    const down = sortAfter(up, "name")

    expect(up).toEqual({ column: "name", isDown: false })
    expect(down).toEqual({ column: "name", isDown: true })
    expect(sortAfter(down, "name")).toEqual({ column: "", isDown: false })
    expect(sortAfter(down, "count")).toEqual({ column: "count", isDown: false })
  })

  it.prop(
    "sorting keeps every row, and is the same done twice",
    [
      Schema.Array(Schema.Int.check(Schema.isBetween({ minimum: -50, maximum: 50 }))),
      Schema.Boolean,
    ],
    ([numbers, isDown]) => {
      const given = numbers.map((number, index) => ({
        id: String(index),
        cells: { name: "", count: String(number) },
      }))
      const once = sorted(given, columns, { column: "count", isDown })

      expect(once.map(({ id }) => id).toSorted()).toEqual(given.map(({ id }) => id).toSorted())
      expect(sorted(once, columns, { column: "count", isDown })).toEqual(once)
    },
  )

  it.live("sorts by a press on a column's heading, and says which way", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Stock)
      yield* Testing.find("table", "Stock")
      expect(cells()).toEqual(["Pears 10", "apples 9", "Figs "])
      expect(sorts()).toEqual(["none", "none"])
      yield* Testing.click("button", "Name")
      yield* Testing.eventually(() => expect(cells()).toEqual(["apples 9", "Figs ", "Pears 10"]))
      expect(sorts()).toEqual(["ascending", "none"])
      yield* Testing.click("button", "Count")
      yield* Testing.click("button", "Count")
      yield* Testing.eventually(() => expect(cells()).toEqual(["Pears 10", "apples 9", "Figs "]))
      expect(sorts()).toEqual(["none", "descending"])
      yield* Testing.click("button", "Clear")
      yield* Testing.eventually(() => expect(cells()).toEqual(["Nothing in stock"]))
    }),
  )
})

const file = (name: string, type: string) => new File(["x"], name, { type })

const drop = (label: string, files: ReadonlyArray<File>) =>
  Effect.sync(() => {
    const zone = screen.getByText(label).closest("label")
    const event = new Event("drop", { bubbles: true, cancelable: true })

    Object.defineProperty(event, "dataTransfer", { value: { files } })
    zone?.dispatchEvent(event)

    return event.defaultPrevented
  })

const isOver = () => document.querySelector(".spar-drop-over") !== null

const move = (type: string) =>
  Effect.sync(() => {
    const event = new Event(type, { bubbles: true, cancelable: true })

    document.querySelector(".spar-drop")?.dispatchEvent(event)

    return event.defaultPrevented
  })

describe("a file drop", () => {
  it("accepts a type, a kind of type or an ending, and anything when nothing is said", () => {
    const pdf = { name: "Report.PDF", type: "application/pdf" }
    const png = { name: "a.png", type: "image/png" }

    expect([isAccepted("", pdf), isAccepted(" , ", pdf)]).toEqual([true, true])
    expect([isAccepted("image/*", png), isAccepted("image/*", pdf)]).toEqual([true, false])
    expect([isAccepted("image/png", png), isAccepted("image/jpeg", png)]).toEqual([true, false])
    expect([isAccepted(".pdf", pdf), isAccepted(".PDF", pdf)]).toEqual([true, true])
    expect([isAccepted(".jpg,.pdf", pdf), isAccepted(".jpg", pdf)]).toEqual([true, false])
  })

  it.live("takes what is dropped and accepted, and names what is not", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Upload)
      yield* Testing.findText("Photos")
      expect(yield* move("dragover")).toBe(true)
      yield* Testing.eventually(() => expect(isOver()).toBe(true))
      yield* move("dragleave")
      yield* Testing.eventually(() => expect(isOver()).toBe(false))
      yield* move("dragover")
      expect(
        yield* drop("Photos", [
          file("a.png", "image/png"),
          file("b.txt", "text/plain"),
          file("c.pdf", "application/pdf"),
          file("d.exe", ""),
        ]),
      ).toBe(true)
      yield* says("Given", "a.png, c.pdf")
      yield* Testing.findText("Not accepted: b.txt, d.exe")
      expect(isOver()).toBe(false)
      yield* drop("Photos", [file("e.txt", "text/plain")])
      yield* Testing.findText("Not accepted: e.txt")
      yield* says("Given", "a.png, c.pdf")
      yield* drop("Photos", [file("f.png", "image/png")])
      yield* says("Given", "f.png")
      yield* Testing.eventually(() => expect(screen.queryByText(/Not accepted/)).toBeNull())
    }),
  )

  it.live("takes one when it is for one, and what is chosen by hand", () =>
    Effect.gen(function* () {
      yield* Testing.mount(UploadOne)

      const input = yield* Effect.sync(() => document.querySelector<HTMLInputElement>("#one"))

      expect([input?.multiple, input?.type]).toEqual([false, "file"])
      yield* drop("One", [file("a", ""), file("b", "")])
      yield* says("Given", "a")
      yield* Effect.sync(() => {
        if (input === null) return

        Object.defineProperty(input, "files", { value: [file("c", "")], configurable: true })
        fireEvent.change(input)
      })
      yield* says("Given", "c")
      yield* Effect.sync(() => {
        if (input === null) return

        Object.defineProperty(input, "files", { value: null })
        fireEvent.change(input)
      })
      yield* Effect.sleep("10 millis")
      yield* says("Given", "c")
    }),
  )
})

const posted = () =>
  ["stay-start", "stay-end"].map(
    (name) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.value,
  )

const picked = () =>
  [...document.querySelectorAll('[aria-selected="true"] button')].map((day) => day.textContent)

describe("a date range picker", () => {
  it("puts two days in order, and says both", () => {
    expect(ordered("2026-02-01", "2026-01-01")).toEqual({ start: "2026-01-01", end: "2026-02-01" })
    expect(ordered("2026-01-01", "2026-01-01")).toEqual({ start: "2026-01-01", end: "2026-01-01" })
    expect(rangeText({ start: "2026-11-10", end: "2026-11-12" })).toBe(
      "November 10, 2026 – November 12, 2026",
    )
    expect(spanning("", "").has("2026-11-10")).toBe(false)
    expect(spanning("2026-11-10", "2026-11-12").has("2026-11-12")).toBe(true)
    expect(among(["2026-11-12", "2026-11-10"]).first).toBe("2026-11-10")
    expect(among([]).first).toBe("")
    expect(toggled(["2026-11-12"], "2026-11-10")).toEqual(["2026-11-10", "2026-11-12"])
    expect(toggled(["2026-11-10", "2026-11-12"], "2026-11-10")).toEqual(["2026-11-12"])
  })

  it.live("shows its days, takes a first and a last in either order, and closes", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Stay)

      const trigger = yield* Testing.find("button", "Stay: November 10, 2026 – November 12, 2026")
      expect(posted()).toEqual(["2026-11-10", "2026-11-12"])
      yield* Effect.sync(() => trigger.click())

      const grid = yield* Testing.find("grid", "November 2026")

      expect(grid.getAttribute("aria-multiselectable")).toBe("true")
      expect(picked()).toEqual(["10", "11", "12"])
      yield* Testing.click("button", "Friday, November 20, 2026")
      yield* Testing.eventually(() => expect(picked()).toEqual(["20"]))
      yield* says("Dates", "2026-11-10 2026-11-12")
      yield* Testing.click("button", "Wednesday, November 18, 2026")
      yield* Testing.gone("grid")
      yield* says("Dates", "2026-11-18 2026-11-20")
      expect(posted()).toEqual(["2026-11-18", "2026-11-20"])
      yield* Testing.eventually(() => expect(document.activeElement).toBe(trigger))
      yield* Effect.sync(() => trigger.click())
      yield* Testing.find("grid", "November 2026")
      yield* Testing.eventually(() => expect(picked()).toEqual(["18", "19", "20"]))
    }),
  )
})
