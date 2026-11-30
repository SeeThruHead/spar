import { Array, Schema } from "effect"
import { parseSync } from "oxc-parser"

const Node = Schema.Struct({ type: Schema.String, start: Schema.Finite })

const isNode = Schema.is(Node)

const isJsx = Schema.is(Schema.Struct({ type: Schema.Literals(["JSXElement", "JSXFragment"]) }))

const isCalled = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Unknown,
    arguments: Schema.Array(Schema.Unknown),
  }),
)

const isEffectMember = Schema.is(
  Schema.Struct({
    type: Schema.Literal("MemberExpression"),
    object: Schema.Struct({ name: Schema.Literal("Effect") }),
    property: Schema.Struct({ name: Schema.String }),
  }),
)

const isComponentName = Schema.is(
  Schema.Struct({
    type: Schema.Literal("Literal"),
    value: Schema.String.check(Schema.isPattern(/^[A-Z]\w*$/)),
  }),
)

const isNamedFunction = Schema.is(
  Schema.Struct({
    type: Schema.Literal("FunctionExpression"),
    id: Schema.Struct({ name: Schema.String }),
  }),
)

const isComponentMake = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      object: Schema.Struct({ name: Schema.Literal("Component") }),
      property: Schema.Struct({ name: Schema.Literal("make") }),
    }),
    arguments: Schema.Array(Schema.Unknown),
  }),
)

const isImported = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ImportDeclaration"),
    source: Schema.Struct({ value: Schema.String.check(Schema.isEndingWith(".tsx")) }),
    specifiers: Schema.Array(Schema.Struct({ local: Schema.Struct({ name: Schema.String }) })),
  }),
)

const isNamed = Schema.is(
  Schema.Struct({ type: Schema.Literal("Identifier"), name: Schema.String }),
)

const isEffect = (node: unknown): boolean =>
  isCalled(node) ? isEffect(node.callee) : isEffectMember(node)

const namesItself = (node: unknown): boolean => {
  if (isComponentMake(node)) return node.arguments.some((given) => isNamedFunction(given))
  if (!isCalled(node) || !isCalled(node.callee) || !isEffectMember(node.callee.callee)) return false
  if (node.callee.callee.property.name !== "fn") return false

  return node.callee.arguments.slice(0, 1).some((name) => isComponentName(name))
}

const drawsWith = (node: unknown, views: ReadonlySet<string>): boolean => {
  if (!isCalled(node) || !isEffectMember(node.callee)) return false
  if (node.callee.property.name !== "map") return false

  return node.arguments
    .slice(-1)
    .some((view) => isNamed(view) && (views.has(view.name) || /^[A-Z]\w*View$/.test(view.name)))
}

const takesViews: ReadonlySet<string> = new Set(["App", "Router", "Server", "Testing", "View"])

const isMemberCall = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      object: Schema.Struct({ name: Schema.String }),
      property: Schema.Struct({ name: Schema.String }),
    }),
    arguments: Schema.Array(Schema.Unknown),
  }),
)

const isDrawing = Schema.is(
  Schema.Struct({
    type: Schema.Literals(["ArrowFunctionExpression", "FunctionExpression"]),
    start: Schema.Finite,
    id: Schema.Null,
    body: Schema.Struct({ type: Schema.Literals(["JSXElement", "JSXFragment"]) }),
  }),
)

const viewsGivenTo = (node: unknown): ReadonlyArray<number> => {
  if (!isMemberCall(node) || !takesViews.has(node.callee.object.name)) return []
  return node.arguments.flatMap((given) => (isDrawing(given) ? [given.start] : []))
}

const childrenOf = (node: object): ReadonlyArray<unknown> =>
  Object.values(node).flatMap((value) => Array.ensure(value))

const namelessIn = (
  node: unknown,
  views: ReadonlySet<string>,
  inEffect: boolean,
): ReadonlyArray<number> => {
  if (!isNode(node) || namesItself(node)) return []
  if (inEffect && isJsx(node)) return [node.start]
  if (drawsWith(node, views)) return [node.start]

  const unnamed = viewsGivenTo(node)
  if (unnamed.length > 0) return unnamed

  const inside = node.type !== "ObjectExpression" && (inEffect || isEffect(node))

  return childrenOf(node).flatMap((child) => namelessIn(child, views, inside))
}

const importedViews = (statements: ReadonlyArray<unknown>): ReadonlySet<string> =>
  new Set(
    statements
      .flatMap((statement) => (isImported(statement) ? statement.specifiers : []))
      .map(({ local }) => local.name)
      .filter((name) => /^[A-Z]/.test(name)),
  )

export const nameless = (file: string, source: string): ReadonlyArray<number> => {
  if (file.includes("/node_modules/")) return []

  const { program } = parseSync(file, source)

  return namelessIn(program, importedViews(program.body), false)
}
