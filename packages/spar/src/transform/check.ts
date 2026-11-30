import { Array, Schema } from "effect"
import { parseSync } from "oxc-parser"
import * as Diagnostics from "../Diagnostics.ts"
import { unprovided } from "./requirements.ts"
import type { Source } from "./requirements.ts"

export type Violation = {
  readonly rule: "jsx-only-in-views" | "no-effect-run-in-views" | "child-needs-a-service"
  readonly code: Diagnostics.Code
  readonly message: string
  readonly file: string
  readonly line: number
  readonly column: number
}

const isNode = Schema.is(Schema.Struct({ type: Schema.String, start: Schema.Finite }))

const isEffectCall = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Effect") }),
      property: Schema.Struct({ name: Schema.String.check(Schema.isStartingWith("run")) }),
    }),
  }),
)

const isComponentMake = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Component") }),
      property: Schema.Struct({ name: Schema.Literal("make") }),
    }),
  }),
)

const isListCall = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      object: Schema.Unknown,
      property: Schema.Struct({ name: Schema.Literals(["map", "flatMap", "mapBy", "reduce"]) }),
    }),
  }),
)

const isEffectModule = Schema.is(Schema.Struct({ name: Schema.Literal("Effect") }))

const buildsList = (node: unknown): boolean =>
  isListCall(node) && !isEffectModule(node.callee.object)

const jsxTypes: ReadonlySet<string> = new Set(["JSXElement", "JSXFragment"])

const codes = {
  "jsx-only-in-views": "SPAR_JSX_OUTSIDE_VIEW",
  "no-effect-run-in-views": "SPAR_EFFECT_RUN_IN_VIEW",
  "child-needs-a-service": "SPAR_CHILD_NEEDS_A_SERVICE",
} as const satisfies Record<Violation["rule"], Diagnostics.Code>

type Where = "outside" | "view" | "hole"

const inCall = (node: unknown, where: Where): Where => {
  if (isComponentMake(node)) return "view"
  if (buildsList(node)) return "hole"

  return where === "outside" ? "outside" : "hole"
}

const inside = (node: unknown, type: string, key: string, where: Where): Where => {
  if (type === "JSXExpressionContainer") return "hole"
  if (type === "CallExpression" && key === "arguments") return inCall(node, where)

  return where
}

const ruleFor = (node: unknown, type: string, where: Where): ReadonlyArray<Violation["rule"]> => {
  if (jsxTypes.has(type)) return where === "hole" ? ["jsx-only-in-views"] : []
  if (isEffectCall(node)) return ["no-effect-run-in-views"]

  return []
}

const isJsx = (type: string, where: Where): Where => (jsxTypes.has(type) ? "view" : where)

const visit = (
  node: unknown,
  where: Where,
): ReadonlyArray<readonly [Violation["rule"], number]> => {
  if (!isNode(node)) return []

  const found = ruleFor(node, node.type, where).map((rule) => [rule, node.start] as const)
  if (found.length > 0) return found

  return Object.entries(node).flatMap(([key, value]) =>
    Array.ensure(value).flatMap((child) =>
      visit(child, inside(node, node.type, key, isJsx(node.type, where))),
    ),
  )
}

const locate = (
  source: string,
  offset: number,
): { readonly line: number; readonly column: number } => {
  const before = source.slice(0, offset)

  return { line: before.split("\n").length, column: offset - before.lastIndexOf("\n") }
}

export const check = (file: string, source: string): ReadonlyArray<Violation> => {
  const program: unknown = parseSync(file, source).program

  return [
    ...visit(program, "outside").map(([rule, offset]) => ({
      rule,
      code: codes[rule],
      message: `${Diagnostics.all[codes[rule]].what} ${Diagnostics.all[codes[rule]].fix}`,
      file,
      ...locate(source, offset),
    })),
    ...unprovided([{ file, source }]),
  ]
}

export const checkAll = (sources: ReadonlyArray<Source>): ReadonlyArray<Violation> =>
  unprovided(sources)

export const format = (
  violations: ReadonlyArray<Omit<Violation, "rule"> & { readonly rule: string }>,
): string =>
  violations
    .map(({ file, line, column, code }) =>
      Diagnostics.text(code, { at: `${file}:${line}:${column}` }),
    )
    .join("\n\n")

export const isViewFile = (path: string): boolean => /\.tsx(\?|$)/.test(path)
