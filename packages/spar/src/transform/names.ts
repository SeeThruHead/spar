import { Schema } from "effect"
import { isAbsolute, relative } from "node:path"
import { parseSync } from "oxc-parser"
import { locate } from "./check.ts"
import { everyNode, isCapital } from "./services.ts"

const Placed = { start: Schema.Finite, end: Schema.Finite }

const isNamedFunction = Schema.is(
  Schema.Struct({
    type: Schema.Literal("FunctionExpression"),
    id: Schema.Struct({ name: Schema.String }),
    ...Placed,
  }),
)

const isComponentMade = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Component") }),
      property: Schema.Struct({ name: Schema.Literal("make") }),
    }),
    arguments: Schema.TupleWithRest(Schema.Tuple([Schema.Unknown, Schema.Unknown]), [
      Schema.Unknown,
    ]),
  }),
)

const isConstant = Schema.is(
  Schema.Struct({
    type: Schema.Literal("VariableDeclarator"),
    id: Schema.Struct({ type: Schema.Literal("Identifier"), name: Schema.String }),
    init: Schema.Struct({ type: Schema.String, ...Placed }),
  }),
)

const isFunctionDeclared = Schema.is(
  Schema.Struct({
    type: Schema.Literal("FunctionDeclaration"),
    id: Schema.Struct({ name: Schema.String }),
  }),
)

const isExported = Schema.is(
  Schema.Struct({
    type: Schema.Literals(["ExportNamedDeclaration", "ExportDefaultDeclaration"]),
    declaration: Schema.Unknown,
  }),
)

const isJsx = Schema.is(Schema.Struct({ type: Schema.Literals(["JSXElement", "JSXFragment"]) }))

const isCalled = Schema.is(
  Schema.Struct({ type: Schema.Literal("CallExpression"), callee: Schema.Unknown }),
)

const isEffectMember = Schema.is(
  Schema.Struct({
    type: Schema.Literal("MemberExpression"),
    object: Schema.Struct({ name: Schema.Literal("Effect") }),
  }),
)

const isPropsView = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("CallExpression"),
      callee: Schema.Struct({
        type: Schema.Literal("MemberExpression"),
        object: Schema.Struct({ name: Schema.Literal("Props") }),
        property: Schema.Struct({ name: Schema.Literal("view") }),
      }),
    }),
  }),
)

const isEffectFn = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    start: Schema.Finite,
    end: Schema.Finite,
    callee: Schema.Struct({
      type: Schema.Literal("CallExpression"),
      callee: Schema.Struct({
        type: Schema.Literal("MemberExpression"),
        object: Schema.Struct({ name: Schema.Literal("Effect") }),
        property: Schema.Struct({ name: Schema.Literal("fn") }),
      }),
      arguments: Schema.TupleWithRest(
        Schema.Tuple([
          Schema.Struct({ value: Schema.String.check(Schema.isPattern(/^[A-Z]\w*$/)) }),
        ]),
        [Schema.Unknown],
      ),
    }),
  }),
)

const functions: ReadonlySet<string> = new Set(["ArrowFunctionExpression", "FunctionExpression"])

const isEffectCall = (node: unknown): boolean =>
  isCalled(node) ? isEffectCall(node.callee) : isEffectMember(node)

type Edit = { readonly at: number; readonly text: string }

type Span = { readonly start: number; readonly end: number }

export type Options = { readonly locations?: boolean }

type Written = { readonly file: string; readonly source: string; readonly locations: boolean }

const parentFolder = "../"

const shortened = (file: string): string => {
  const fromHere = relative(process.cwd(), file).replaceAll("\\", "/")
  if (!fromHere.startsWith(parentFolder) && !isAbsolute(fromHere)) return fromHere

  return file.replaceAll("\\", "/").split("/").slice(-3).join("/")
}

const placeOf = ({ file, source }: Written, offset: number): string => {
  const { line, column } = locate(source, offset)

  return `"${shortened(file)}:${line}:${column}"`
}

const argument = (written: Written, offset: number): string =>
  written.locations ? `, ${placeOf(written, offset)}` : ""

const property = (written: Written, offset: number): string =>
  written.locations
    ? `, "~spar/at": { value: ${placeOf(written, offset)}, configurable: true }`
    : ""

const wrapped = (written: Written, name: string, { start, end }: Span): ReadonlyArray<Edit> => [
  { at: start, text: `/* @__PURE__ */ __sparNamed("${name}", ` },
  { at: end, text: `${argument(written, start)})` },
]

const saying = (written: Written, name: string, { start, end }: Span): ReadonlyArray<Edit> => [
  { at: start, text: "/* @__PURE__ */ Object.defineProperties(" },
  {
    at: end,
    text: `, { name: { value: "${name}", configurable: true }${property(written, start)} })`,
  },
]

const editsFor = (written: Written, node: object): ReadonlyArray<Edit> => {
  if (isComponentMade(node)) {
    const [, build] = node.arguments

    return isNamedFunction(build) ? wrapped(written, build.id.name, build) : []
  }
  if (isEffectFn(node)) return saying(written, node.callee.arguments[0].value, node)
  if (!isConstant(node) || !isCapital(node.id.name)) return []
  if (isEffectFn(node.init)) return []

  return functions.has(node.init.type) || isEffectCall(node.init) || isPropsView(node.init)
    ? wrapped(written, node.id.name, node.init)
    : []
}

const declarationOf = (statement: unknown): unknown =>
  isExported(statement) ? statement.declaration : statement

const declaredIn = (statements: ReadonlyArray<unknown>): ReadonlyArray<string> =>
  statements.map(declarationOf).flatMap((statement) => {
    if (!isFunctionDeclared(statement) || !isCapital(statement.id.name)) return []

    return everyNode(statement).some(isJsx) ? [statement.id.name] : []
  })

const isInstalled = (file: string): boolean => file.includes("/node_modules/")

const mayMakeOthers = (file: string, source: string): boolean => {
  if (isInstalled(file)) return false

  return file.endsWith(".tsx") || source.includes('from "spar"')
}

export const nameComponents = (
  file: string,
  source: string,
  { locations = true }: Options = {},
): string => {
  const others = mayMakeOthers(file, source)
  if (!others && !source.includes("Effect.fn(")) return source

  const { program } = parseSync(file, source)
  const edits = everyNode(program)
    .flatMap((node) =>
      others || isEffectFn(node) ? editsFor({ file, source, locations }, node) : [],
    )
    .toSorted((left, right) => right.at - left.at)
  const declared = (others ? declaredIn(program.body) : []).map(
    (name) => `__sparNamed("${name}", ${name}); `,
  )
  if (edits.length === 0 && declared.length === 0) return source

  const edited = edits.reduce(
    (text, edit) => `${text.slice(0, edit.at)}${edit.text}${text.slice(edit.at)}`,
    source,
  )

  if (!edited.includes("__sparNamed(") && declared.length === 0) return edited

  return `import { named as __sparNamed } from "spar/named"; ${declared.join("")}${edited}`
}
