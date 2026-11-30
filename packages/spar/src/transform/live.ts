import { Array, Option, Schema } from "effect"
import { childrenOf, everyNode, isNode } from "./services.ts"

export type Edit = { readonly at: number; readonly end?: number; readonly text: string }

export type Rule = "prop-read-once" | "effect-in-a-hole" | "view-of-needs-a-function"

export type Problem = readonly [Rule, number]

type Found = {
  readonly edits: ReadonlyArray<Edit>
  readonly problems: ReadonlyArray<Problem>
  readonly drawn: ReadonlyArray<number>
}

type Read = {
  readonly start: number
  readonly end: number
  readonly shorthand: boolean
  readonly isTested: boolean
}

const nothing: Found = { edits: [], problems: [], drawn: [] }

const both = (left: Found, right: Found): Found => ({
  edits: [...left.edits, ...right.edits],
  problems: [...left.problems, ...right.problems],
  drawn: [...left.drawn, ...right.drawn],
})

const all = (found: ReadonlyArray<Found>): Found => found.reduce(both, nothing)

const problem = (rule: Rule, at: number): Found => ({ ...nothing, problems: [[rule, at]] })

const Placed = { start: Schema.Finite, end: Schema.Finite }

const Span = Schema.Struct({ type: Schema.String, ...Placed })

const Identifier = Schema.Struct({
  type: Schema.Literal("Identifier"),
  name: Schema.String,
  ...Placed,
})

const isIdentifier = Schema.is(Identifier)

const ofType = (...types: ReadonlyArray<string>) => {
  const known = new Set(types)

  return (node: unknown): boolean => isNode(node) && known.has(node.type)
}

const isFunction = Schema.is(
  Schema.Struct({
    type: Schema.Literals(["ArrowFunctionExpression", "FunctionExpression"]),
    params: Schema.Array(Schema.Unknown),
    body: Schema.Unknown,
    ...Placed,
  }),
)

const isViewOf = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      object: Schema.Struct({ name: Schema.Literal("View") }),
      property: Schema.Struct({ name: Schema.Literal("of") }),
    }),
    arguments: Schema.NonEmptyArray(Span),
    ...Placed,
  }),
)

const isViewLive = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      object: Schema.Struct({ name: Schema.Literal("View") }),
      property: Schema.Struct({ name: Schema.Literal("live") }),
    }),
    arguments: Schema.Tuple([Span]),
    ...Placed,
  }),
)

const isMember = Schema.is(
  Schema.Struct({
    type: Schema.Literal("MemberExpression"),
    object: Schema.Unknown,
    property: Schema.Unknown,
    computed: Schema.Boolean,
    ...Placed,
  }),
)

const isProperty = Schema.is(
  Schema.Struct({
    type: Schema.Literal("Property"),
    key: Schema.Unknown,
    value: Schema.Unknown,
    computed: Schema.Boolean,
    shorthand: Schema.Boolean,
    ...Placed,
  }),
)

const isPattern = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ObjectPattern"),
    properties: Schema.Array(Schema.Unknown),
    ...Placed,
  }),
)

const isObject = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ObjectExpression"),
    properties: Schema.Array(Schema.Unknown),
    ...Placed,
  }),
)

const isArray = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ArrayExpression"),
    elements: Schema.Array(Schema.Unknown),
    ...Placed,
  }),
)

const isContainer = Schema.is(
  Schema.Struct({ type: Schema.Literal("JSXExpressionContainer"), expression: Span }),
)

const isAttribute = Schema.is(
  Schema.Struct({
    type: Schema.Literal("JSXAttribute"),
    name: Schema.Struct({ ...Placed }),
    value: Schema.Unknown,
  }),
)

const isSpread = Schema.is(
  Schema.Struct({ type: Schema.Literal("JSXSpreadAttribute"), argument: Span }),
)

const isElement = Schema.is(
  Schema.Struct({
    type: Schema.Literal("JSXElement"),
    openingElement: Schema.Struct({
      name: Schema.Struct({ ...Placed }),
      attributes: Schema.Array(Schema.Unknown),
    }),
    children: Schema.Array(Schema.Unknown),
  }),
)

const isFragment = Schema.is(
  Schema.Struct({ type: Schema.Literal("JSXFragment"), children: Schema.Array(Schema.Unknown) }),
)

const isBlock = Schema.is(
  Schema.Struct({ type: Schema.Literal("BlockStatement"), body: Schema.Array(Schema.Unknown) }),
)

const isReturn = Schema.is(
  Schema.Struct({ type: Schema.Literal("ReturnStatement"), argument: Schema.Unknown }),
)

const isMutatingCall = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      property: Schema.Struct({
        name: Schema.Literals([
          "push",
          "pop",
          "shift",
          "unshift",
          "splice",
          "sort",
          "reverse",
          "fill",
          "copyWithin",
        ]),
      }),
    }),
  }),
)

const isConditional = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ConditionalExpression"),
    test: Span,
    consequent: Span,
    alternate: Span,
  }),
)

const isLogical = Schema.is(
  Schema.Struct({
    type: Schema.Literal("LogicalExpression"),
    operator: Schema.String,
    left: Span,
    right: Span,
  }),
)

const isNot = Schema.is(
  Schema.Struct({
    type: Schema.Literal("UnaryExpression"),
    operator: Schema.Literal("!"),
    argument: Schema.Unknown,
  }),
)

const isTemplate = Schema.is(
  Schema.Struct({
    type: Schema.Literal("TemplateLiteral"),
    expressions: Schema.Array(Schema.Unknown),
  }),
)

const isChange = ofType("AssignmentExpression", "UpdateExpression", "AwaitExpression")

const isTyped = ofType("TSAsExpression", "TSNonNullExpression", "TSSatisfiesExpression")

const isAnyType = (node: unknown): boolean =>
  isNode(node) && node.type.startsWith("TS") && !isTyped(node)

type Props = { readonly whole: Option.Option<string>; readonly locals: ReadonlySet<string> }

type Reads = {
  readonly reads: ReadonlyArray<Read>
  readonly problems: ReadonlyArray<Problem>
}

const unread: Reads = { reads: [], problems: [] }

const readsAll = (found: ReadonlyArray<Reads>): Reads => ({
  reads: found.flatMap(({ reads }) => reads),
  problems: found.flatMap(({ problems }) => problems),
})

const namesIn = (pattern: unknown): ReadonlyArray<string> =>
  everyNode(pattern).flatMap((node) => (isIdentifier(node) ? [node.name] : []))

const isDeclarator = Schema.is(
  Schema.Struct({ type: Schema.Literal("VariableDeclarator"), id: Schema.Unknown }),
)

const boundIn = (params: ReadonlyArray<unknown>, body: unknown): ReadonlyArray<string> => [
  ...params.flatMap(namesIn),
  ...everyNode(body).flatMap((node) => (isDeclarator(node) ? namesIn(node.id) : [])),
]

const without = (props: Props, names: ReadonlyArray<string>): Props => ({
  whole: Option.filter(props.whole, (name) => !names.includes(name)),
  locals: new Set([...props.locals].filter((name) => !names.includes(name))),
})

const isWhole = (props: Props, node: unknown): boolean =>
  isIdentifier(node) && Option.contains(props.whole, node.name)

const readOf = (start: number, end: number, shorthand = false): Reads => ({
  reads: [{ start, end, shorthand, isTested: false }],
  problems: [],
})

const readsOfMember = (props: Props, node: Schema.Schema.Type<typeof Member>): Reads => {
  if (isWhole(props, node.object) && !node.computed) return readOf(node.start, node.end)

  return readsAll([
    readsIn(props, node.object),
    node.computed ? readsIn(props, node.property) : unread,
  ])
}

const Member = Schema.Struct({
  type: Schema.Literal("MemberExpression"),
  object: Schema.Unknown,
  property: Schema.Unknown,
  computed: Schema.Boolean,
  ...Placed,
})

const isLocal = (props: Props, node: unknown): node is typeof Identifier.Type =>
  isIdentifier(node) && props.locals.has(node.name)

const readsOfProperty = (props: Props, node: Schema.Schema.Type<typeof Property>): Reads => {
  if (node.shorthand && isLocal(props, node.value)) return readOf(node.start, node.end, true)

  return readsAll([node.computed ? readsIn(props, node.key) : unread, readsIn(props, node.value)])
}

const Property = Schema.Struct({
  type: Schema.Literal("Property"),
  key: Schema.Unknown,
  value: Schema.Unknown,
  computed: Schema.Boolean,
  shorthand: Schema.Boolean,
  ...Placed,
})

const readsIn = (props: Props, node: unknown): Reads => {
  if (!isNode(node) || isAnyType(node)) return unread
  if (isMember(node)) return readsOfMember(props, node)
  if (isProperty(node)) return readsOfProperty(props, node)
  if (isWhole(props, node)) return { reads: [], problems: [["prop-read-once", node.start]] }
  if (isLocal(props, node)) return readOf(node.start, node.start + node.name.length)
  if (isFunction(node)) return readsIn(without(props, boundIn(node.params, node.body)), node.body)

  return tested(node, readsAll(childrenOf(node).map((child) => readsIn(props, child))))
}

const testsOf = (node: unknown): ReadonlyArray<unknown> => {
  if (isConditional(node)) return [node.test]
  if (isLogical(node)) return [node.left]
  if (isNot(node)) return [node.argument]

  return isTemplate(node) ? node.expressions : []
}

const tested = (node: unknown, { reads, problems }: Reads): Reads => {
  const tests = testsOf(node).map(unwrapped).filter(isSpan)

  return {
    reads: reads.map((read) => ({
      ...read,
      isTested: read.isTested || tests.some((test) => isBare([read], test)),
    })),
    problems,
  }
}

const replaced = (
  source: string,
  span: { readonly start: number; readonly end: number },
  reads: ReadonlyArray<Read>,
  as: (text: string) => string,
): string =>
  reads
    .toSorted((left, right) => right.start - left.start)
    .reduce(
      (text, read) => {
        const name = source.slice(read.start, read.end)
        const value = read.isTested ? `${runtime}.plain(${as(name)})` : as(name)
        const next = read.shorthand ? `${name}: ${value}` : value

        return text.slice(0, read.start - span.start) + next + text.slice(read.end - span.start)
      },
      source.slice(span.start, span.end),
    )

const runtime = "__sparLive"

const changesIn = (node: unknown): ReadonlyArray<Problem> =>
  everyNode(node).flatMap((inner) =>
    isNode(inner) && (isChange(inner) || isMutatingCall(inner))
      ? [["effect-in-a-hole", inner.start] as const]
      : [],
  )

type Spanned = { readonly start: number; readonly end: number }

type View = { readonly source: string; readonly props: Props }

const isBare = (reads: ReadonlyArray<Read>, span: Spanned): boolean =>
  reads.some(({ start, end }) => start === span.start && end === span.end)

type Text = { readonly text: Option.Option<string>; readonly problems: ReadonlyArray<Problem> }

const holeOf = (
  view: View,
  reads: ReadonlyArray<Read>,
  bodyWith: (local: (name: string) => string) => string,
): string => {
  const names = Array.dedupe(reads.map(({ start, end }) => view.source.slice(start, end)))
  const local = (name: string): string => `__spar${names.indexOf(name)}`

  return `${runtime}.hole([${names.join(", ")}], (${names.map(local).join(", ")}) => (${bodyWith(local)}))`
}

const computed = (view: View, node: Spanned & { readonly type: string }): Text => {
  const { reads, problems } = readsIn(view.props, node)
  if (reads.length === 0) return { text: Option.none(), problems }
  if (isBare(reads, node)) return { text: Option.none(), problems }

  return {
    text: Option.some(holeOf(view, reads, (local) => replaced(view.source, node, reads, local))),
    problems: [...problems, ...changesIn(node)],
  }
}

const hasJsx = (node: unknown): boolean => everyNode(node).some(isJsx)

type Choice = {
  readonly tests: ReadonlyArray<Spanned>
  readonly arms: ReadonlyArray<Spanned & { readonly type: string }>
  readonly pick: (textOf: (test: Spanned) => string, armOf: (arm: Spanned) => number) => string
}

const isEmpty = (node: { readonly type: string }): boolean => {
  if (isLiteral(node)) return node.value === null || node.value === false

  return isIdentifier(node) && node.name === "undefined"
}

const isLiteral = Schema.is(
  Schema.Struct({ type: Schema.Literal("Literal"), value: Schema.Unknown }),
)

const leaf = (node: Spanned & { readonly type: string }): Choice =>
  isEmpty(node) ? empty : { tests: [], arms: [node], pick: (_textOf, armOf) => String(armOf(node)) }

const empty: Choice = { tests: [], arms: [], pick: () => "-1" }

const choiceIn = (node: Spanned & { readonly type: string }): Choice =>
  Option.getOrElse(choiceOf(node), () => leaf(node))

const choiceOf = (given: unknown): Option.Option<Choice> => {
  const node = unwrapped(given)
  if (!hasJsx(node)) return Option.none()
  if (isConditional(node))
    return Option.some(either(node.test, choiceIn(node.consequent), choiceIn(node.alternate)))
  if (isLogical(node) && node.operator === "&&")
    return Option.some(either(node.left, choiceIn(node.right), empty))

  return Option.none()
}

const either = (test: Spanned, then: Choice, otherwise: Choice): Choice => ({
  tests: [test, ...then.tests, ...otherwise.tests],
  arms: [...then.arms, ...otherwise.arms],
  pick: (textOf, armOf) =>
    `(${textOf(test)}) ? ${then.pick(textOf, armOf)} : ${otherwise.pick(textOf, armOf)}`,
})

export const applied = (source: string, span: Spanned, edits: ReadonlyArray<Edit>): string =>
  edits
    .toSorted((left, right) => right.at - left.at)
    .reduce(
      (text, edit) =>
        text.slice(0, edit.at - span.start) +
        edit.text +
        text.slice((edit.end ?? edit.at) - span.start),
      source.slice(span.start, span.end),
    )

const armIn = (view: View, arm: Spanned & { readonly type: string }): Found => {
  const node = unwrapped(arm)
  if (!isJsx(node) || !isSpan(node)) return childOf(view, arm)

  const inside = drawnIn(view, node)

  return { ...inside, drawn: [...inside.drawn, node.start] }
}

const chosen = (view: View, span: Spanned, choice: Choice): Found => {
  const tests = choice.tests.map((test) => ({ test, ...readsIn(view.props, test) }))
  const reads = tests.flatMap((each) =>
    each.reads.map((read) => ({ ...read, isTested: read.isTested || isBare([read], each.test) })),
  )
  const arms = choice.arms.map((arm) => ({ arm, inside: armIn(view, arm) }))
  const within = (test: Spanned) =>
    reads.filter(({ start, end }) => start >= test.start && end <= test.end)
  const index = holeOf(view, reads, (local) =>
    choice.pick(
      (test) => replaced(view.source, test, within(test), local),
      (arm) => choice.arms.findIndex(({ start }) => start === arm.start),
    ),
  )
  const drawn = arms.map(({ arm, inside }) => `() => (${applied(view.source, arm, inside.edits)})`)

  return {
    edits: [
      { at: span.start, end: span.end, text: `${runtime}.choose(${index}, [${drawn.join(", ")}])` },
    ],
    problems: [
      ...tests.flatMap(({ test, problems }) => [...problems, ...changesIn(test)]),
      ...arms.flatMap(({ inside }) => inside.problems),
    ],
    drawn: arms.flatMap(({ inside }) => inside.drawn),
  }
}

const atTheTime = (view: View, node: Spanned & { readonly type: string }): Text => {
  const { reads, problems } = readsIn(view.props, node)
  if (reads.length === 0 || isBare(reads, node)) return { text: Option.none(), problems }

  return {
    text: Option.some(replaced(view.source, node, reads, (name) => `${runtime}.now(${name})`)),
    problems,
  }
}

const handledAt = (view: View, node: Spanned & { readonly type: string }): Text => {
  const read = atTheTime(view, node)
  if (isFunction(node)) return read

  return {
    ...read,
    text: Option.map(read.text, (text) => `${runtime}.handler(() => (${text}))`),
  }
}

const handedOver = (view: View, node: unknown): Option.Option<Text> => {
  if (!isViewLive(node)) return Option.none()

  const [value] = node.arguments
  const inner = computed(view, value)
  const text = Option.getOrElse(inner.text, () => view.source.slice(value.start, value.end))

  return Option.some({ ...inner, text: Option.some(`${runtime}.handed(${text})`) })
}

const found = ({ start, end }: Spanned, { text, problems }: Text): Found => ({
  drawn: [],
  edits: Option.match(text, {
    onNone: () => [],
    onSome: (now) => [{ at: start, end, text: now }],
  }),
  problems,
})

const valueOf = (view: View, node: Spanned & { readonly type: string }): Text =>
  Option.getOrElse(handedOver(view, node), () =>
    isFunction(node) ? atTheTime(view, node) : computed(view, node),
  )

const childOf = (view: View, node: Spanned & { readonly type: string }): Found => {
  const choice = choiceOf(node)
  if (Option.isSome(choice)) return chosen(view, node, choice.value)
  if (!isArray(node)) return found(node, valueOf(view, node))

  return all(node.elements.filter(isSpan).map((element) => childOf(view, element)))
}

const isSpan = Schema.is(Span)

const isComponentTag = (tag: string): boolean => /^[A-Z]|\./.test(tag)

const givenTo = (view: View, tag: string, node: Spanned & { readonly type: string }): Text => {
  if (Option.isSome(handedOver(view, node)) || isFunction(node)) return valueOf(view, node)

  const value = computed(view, node)
  const { reads } = readsIn(view.props, node)
  if (reads.length === 0) return value

  const text = Option.getOrElse(value.text, () => view.source.slice(node.start, node.end))

  return { ...value, text: Option.some(`${runtime}.given(${tag}, ${text})`) }
}

const eachValue = (view: View, properties: ReadonlyArray<unknown>): Found =>
  all(
    properties
      .filter(isProperty)
      .filter(({ shorthand }) => !shorthand)
      .map(({ value }) => value)
      .filter(isSpan)
      .map((value) => found(value, valueOf(view, value))),
  )

const canBeEach = (node: unknown): boolean =>
  isObject(node) && node.properties.every((property) => isProperty(property) && !property.computed)

const attributeIn = (view: View, tag: string, attribute: unknown): Found => {
  if (isSpread(attribute)) return spreadIn(view, tag, attribute.argument)
  if (!isAttribute(attribute) || !isContainer(attribute.value)) return nothing

  const name = view.source.slice(attribute.name.start, attribute.name.end)
  const node = attribute.value.expression
  if (/^on[A-Z]/.test(name)) return found(node, handledAt(view, node))
  const choice = choiceOf(node)
  if (Option.isSome(choice)) return chosen(view, node, choice.value)
  if (isComponentTag(tag) && name !== "key") return found(node, givenTo(view, tag, node))
  if (isObject(node) && canBeEach(node)) return eachValue(view, node.properties)

  return found(node, valueOf(view, node))
}

const spreadIn = (view: View, tag: string, node: Spanned & { readonly type: string }): Found => {
  if (!isWhole(view.props, node)) return found(node, computed(view, node))
  if (!isComponentTag(tag)) return nothing

  const text = `${runtime}.givenAll(${tag}, ${view.source.slice(node.start, node.end)})`

  return { ...nothing, edits: [{ at: node.start, end: node.end, text }] }
}

const drawnIn = (view: View, node: unknown): Found => {
  if (isContainer(node)) return childOf(view, node.expression)
  if (isFragment(node)) return all(node.children.map((child) => drawnIn(view, child)))
  if (!isElement(node)) return nothing

  const { name, attributes } = node.openingElement
  const tag = view.source.slice(name.start, name.end)

  return all([
    ...attributes.map((attribute) => attributeIn(view, tag, attribute)),
    ...node.children.map((child) => drawnIn(view, child)),
  ])
}

const isJsx = ofType("JSXElement", "JSXFragment")

const isParenthesized = Schema.is(
  Schema.Struct({ type: Schema.Literal("ParenthesizedExpression"), expression: Schema.Unknown }),
)

const unwrapped = (node: unknown): unknown =>
  isParenthesized(node) ? unwrapped(node.expression) : node

const outside = (view: View, node: unknown): Found => {
  const { reads, problems } = readsIn(view.props, node)

  return {
    ...nothing,
    problems: [...reads.map(({ start }) => ["prop-read-once", start] as const), ...problems],
  }
}

const bodyOf = (view: View, body: unknown): Found => {
  const drawn = unwrapped(body)
  if (isJsx(drawn)) return drawnIn(view, drawn)
  if (!isBlock(body)) return outside(view, body)

  return all(
    body.body.map((statement) =>
      isReturn(statement) && isJsx(unwrapped(statement.argument))
        ? drawnIn(view, unwrapped(statement.argument))
        : outside(view, statement),
    ),
  )
}

const simple = (property: unknown): ReadonlyArray<string> =>
  isProperty(property) && isIdentifier(property.value) ? [property.value.name] : []

const propsOf = (param: unknown): Option.Option<Props> => {
  if (param === undefined) return Option.some({ whole: Option.none(), locals: new Set() })
  if (isIdentifier(param)) return Option.some({ whole: Option.some(param.name), locals: new Set() })
  if (!isPattern(param)) return Option.none()

  const names = param.properties.flatMap(simple)

  return names.length === param.properties.length
    ? Option.some({ whole: Option.none(), locals: new Set(names) })
    : Option.none()
}

const viewIn = (source: string, node: object): Found => {
  if (!isViewOf(node)) return nothing

  const [draw] = node.arguments
  if (!isFunction(draw)) return problem("view-of-needs-a-function", draw.start)

  const [param] = draw.params

  return Option.match(propsOf(param), {
    onNone: () => problem("prop-read-once", draw.start),
    onSome: (props) => {
      const inside = bodyOf({ source, props }, draw.body)

      return { ...inside, edits: [...inside.edits, { at: draw.end, text: ", true" }] }
    },
  })
}

export const liveIn = (source: string, program: unknown): Found =>
  source.includes("View.of(")
    ? all(everyNode(program).map((node) => viewIn(source, node)))
    : nothing

export const imported = (code: string): string =>
  code.includes(`${runtime}.`) ? `import * as ${runtime} from "spar/live"; ` : ""
