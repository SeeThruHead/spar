import { Schema } from "effect"
import { parseSync } from "oxc-parser"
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

const wrapped = (name: string, { start, end }: Span): ReadonlyArray<Edit> => [
  { at: start, text: `/* @__PURE__ */ __sparNamed("${name}", ` },
  { at: end, text: ")" },
]

const editsFor = (node: object): ReadonlyArray<Edit> => {
  if (isComponentMade(node)) {
    const [, build] = node.arguments

    return isNamedFunction(build) ? wrapped(build.id.name, build) : []
  }
  if (isEffectFn(node)) return wrapped(node.callee.arguments[0].value, node)
  if (!isConstant(node) || !isCapital(node.id.name)) return []
  if (isEffectFn(node.init)) return []

  return functions.has(node.init.type) || isEffectCall(node.init) || isPropsView(node.init)
    ? wrapped(node.id.name, node.init)
    : []
}

const declarationOf = (statement: unknown): unknown =>
  isExported(statement) ? statement.declaration : statement

const declaredIn = (statements: ReadonlyArray<unknown>): ReadonlyArray<string> =>
  statements.map(declarationOf).flatMap((statement) => {
    if (!isFunctionDeclared(statement) || !isCapital(statement.id.name)) return []

    return everyNode(statement).some(isJsx) ? [statement.id.name] : []
  })

const mayMakeComponents = (file: string, source: string): boolean => {
  if (file.includes("/node_modules/")) return false

  return file.endsWith(".tsx") || source.includes('from "spar"')
}

export const nameComponents = (file: string, source: string): string => {
  if (!mayMakeComponents(file, source)) return source

  const { program } = parseSync(file, source)
  const edits = everyNode(program)
    .flatMap(editsFor)
    .toSorted((left, right) => right.at - left.at)
  const declared = declaredIn(program.body).map((name) => `__sparNamed("${name}", ${name}); `)
  if (edits.length === 0 && declared.length === 0) return source

  const edited = edits.reduce(
    (text, edit) => `${text.slice(0, edit.at)}${edit.text}${text.slice(edit.at)}`,
    source,
  )

  return `import { named as __sparNamed } from "spar/named"; ${declared.join("")}${edited}`
}
