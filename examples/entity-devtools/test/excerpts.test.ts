import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { pieces, tokens } from "../src/oneClick.ts"

const squeezed = (text: string) => text.replace(/\s+/g, " ").trim()

it.each(pieces.map((piece) => [piece.file, piece] as const))(
  "the code shown for %s is in that file as written",
  (file, piece) => {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8")

    expect(squeezed(source)).toContain(squeezed(piece.code))
  },
)

it("highlighting keeps every character of the code", () => {
  const code = pieces.map((piece) => piece.code).join("\n")

  expect(
    tokens(code)
      .map((token) => token.text)
      .join(""),
  ).toBe(code)
})
