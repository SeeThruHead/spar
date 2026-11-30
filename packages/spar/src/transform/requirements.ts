import { dirname, join } from "node:path"
import { Array, Option, Schema } from "effect"
import { parseSync } from "oxc-parser"
import * as Diagnostics from "../Diagnostics.ts"
import {
  atTopLevel,
  componentNeeds,
  everyNode,
  isCapital,
  isDeclared,
  isEffectComponent,
} from "./services.ts"

export type Source = { readonly file: string; readonly source: string }

export type Unprovided = {
  readonly rule: "child-needs-a-service"
  readonly code: "SPAR_CHILD_NEEDS_A_SERVICE"
  readonly message: string
  readonly file: string
  readonly line: number
  readonly column: number
}

type Use = { readonly name: string; readonly at: number }

type Part = {
  readonly name: string
  readonly file: string
  readonly source: string
  readonly needs: ReadonlyArray<string>
  readonly gives: ReadonlyArray<string>
  readonly layers: ReadonlyArray<unknown>
  readonly uses: ReadonlyArray<Use>
}

type Imported = { readonly file: string; readonly name: string }

type Facts = {
  readonly file: string
  readonly source: string
  readonly declared: ReadonlyMap<string, unknown>
  readonly imports: ReadonlyMap<string, Imported>
  readonly parts: ReadonlyMap<string, Part>
  readonly mounts: ReadonlyArray<{ readonly name: string; readonly layer: unknown }>
}

const Named = Schema.Struct({ type: Schema.Literal("Identifier"), name: Schema.String })

const isMade = Schema.is(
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

const isJsx = Schema.is(Schema.Struct({ type: Schema.Literals(["JSXElement", "JSXFragment"]) }))

const isArrow = Schema.is(
  Schema.Struct({ type: Schema.Literal("ArrowFunctionExpression"), body: Schema.Unknown }),
)

const isCall = Schema.is(
  Schema.Struct({ type: Schema.Literal("CallExpression"), callee: Schema.Unknown }),
)

const isMember = Schema.is(
  Schema.Struct({ type: Schema.Literal("MemberExpression"), object: Named }),
)

const isBeside = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      type: Schema.Literal("MemberExpression"),
      object: Named,
      property: Schema.Struct({ name: Schema.Literals(["with", "beside"]) }),
    }),
  }),
)

const isName = Schema.is(
  Schema.Struct({
    type: Schema.Literals(["Identifier", "JSXIdentifier"]),
    name: Schema.String,
    start: Schema.Finite,
  }),
)

const isImport = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ImportDeclaration"),
    source: Schema.Struct({ value: Schema.String }),
    specifiers: Schema.Array(Schema.Unknown),
  }),
)

const isSpecifier = Schema.is(
  Schema.Struct({
    type: Schema.Literal("ImportSpecifier"),
    local: Named,
    imported: Schema.Struct({ name: Schema.String }),
  }),
)

const appMount = Schema.Struct({
  type: Schema.Literal("MemberExpression"),
  object: Schema.Struct({ name: Schema.Literals(["App", "Server"]) }),
  property: Schema.Struct({
    name: Schema.Literals([
      "mount",
      "hydrate",
      "render",
      "renderToString",
      "renderToStream",
      "renderInPieces",
    ]),
  }),
})

const coreMount = Schema.Struct({
  type: Schema.Literal("Identifier"),
  name: Schema.Literal("mount"),
})

const isMount = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Union([appMount, coreMount]),
    arguments: Schema.Tuple([Named, Schema.Struct({ properties: Schema.Array(Schema.Unknown) })]),
  }),
)

const isLayerOption = Schema.is(
  Schema.Struct({
    type: Schema.Literal("Property"),
    key: Schema.Struct({ name: Schema.Literal("layer") }),
    value: Schema.Unknown,
  }),
)

const isRelative = (path: string): boolean => path.startsWith(".")

const fileFor = (from: string, path: string, known: ReadonlySet<string>): string | null => {
  const base = join(dirname(from), path)

  return [base, `${base}.ts`, `${base}.tsx`].find((candidate) => known.has(candidate)) ?? null
}

const importsOf = (
  file: string,
  nodes: ReadonlyArray<object>,
  known: ReadonlySet<string>,
): ReadonlyMap<string, Imported> =>
  new Map(
    nodes.flatMap((node) => {
      if (!isImport(node) || !isRelative(node.source.value)) return []

      const target = fileFor(file, node.source.value, known)
      if (target === null) return []

      return node.specifiers.flatMap((specifier) =>
        isSpecifier(specifier)
          ? [[specifier.local.name, { file: target, name: specifier.imported.name }] as const]
          : [],
      )
    }),
  )

const usesIn = (init: unknown, own: string): ReadonlyArray<Use> =>
  everyNode(init).flatMap((node) =>
    isName(node) && isCapital(node.name) && node.name !== own
      ? [{ name: node.name, at: node.start }]
      : [],
  )

type Where = {
  readonly file: string
  readonly source: string
  readonly topLevel: ReadonlyMap<string, unknown>
}

const isEffectBuilt = (init: unknown): boolean => {
  if (isArrow(init)) return isEffectBuilt(init.body)
  if (isCall(init)) return isEffectBuilt(init.callee)
  if (!isMember(init)) return false

  return init.object.name === "Effect"
}

const isServiceRead = Schema.is(
  Schema.Struct({
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Effect") }),
      property: Schema.Struct({ name: Schema.Literal("service") }),
    }),
    arguments: Schema.Tuple([Named]),
  }),
)

const isServiceMapped = Schema.is(
  Schema.Struct({
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Effect") }),
      property: Schema.Struct({ name: Schema.Literals(["map", "flatMap"]) }),
    }),
    arguments: Schema.Tuple([Named, Schema.Unknown]),
  }),
)

const isServiceGiven = Schema.is(
  Schema.Struct({
    callee: Schema.Struct({
      callee: Schema.Struct({
        object: Schema.Struct({ name: Schema.Literal("Effect") }),
        property: Schema.Struct({ name: Schema.Literal("fn") }),
      }),
    }),
    arguments: Schema.TupleWithRest(Schema.Tuple([Schema.Struct({ body: Named })]), [
      Schema.Unknown,
    ]),
  }),
)

const serviceReadIn = (node: unknown): ReadonlyArray<string> => {
  if (isServiceGiven(node)) return [node.arguments[0].body.name]

  return isServiceRead(node) || isServiceMapped(node) ? [node.arguments[0].name] : []
}

const isProvided = Schema.is(
  Schema.Struct({
    type: Schema.Literal("CallExpression"),
    callee: Schema.Struct({
      object: Schema.Struct({ name: Schema.Literal("Effect") }),
      property: Schema.Struct({
        name: Schema.Literals(["provide", "provideService", "provideServiceEffect"]),
      }),
    }),
    arguments: Schema.Array(Schema.Unknown),
  }),
)

const behaviours = (topLevel: ReadonlyMap<string, unknown>): ReadonlyMap<string, unknown> =>
  new Map([...topLevel].filter(([name]) => !isCapital(name)))

const isDrawn = (node: unknown): boolean => isJsx(node) || isEffectComponent(node)

const builtOf = (where: Where, name: string, init: unknown): Option.Option<Part> => {
  if (!isCapital(name)) return Option.none()

  const inside = everyNode(init)
  if (!isEffectBuilt(init) && !inside.some(isDrawn)) return Option.none()

  return Option.some({
    name,
    file: where.file,
    source: where.source,
    needs: Array.dedupe([
      ...componentNeeds([init], behaviours(where.topLevel)),
      ...inside.flatMap(serviceReadIn).filter(isCapital),
    ]),
    gives: [],
    layers: inside.flatMap((node) => (isProvided(node) ? node.arguments : [])),
    uses: usesIn(init, name),
  })
}

const madeOf = (where: Where, name: string, init: unknown): Option.Option<Part> => {
  const inside = everyNode(init)
  const made = inside.flatMap((node) => (isMade(node) ? [node] : []))
  const beside = inside.flatMap((node) => (isBeside(node) ? [node.callee.object.name] : []))
  if (made.length === 0 && beside.length === 0) return Option.none()

  const built = Option.toArray(builtOf(where, name, init))

  return Option.some({
    name,
    file: where.file,
    source: where.source,
    needs: Array.dedupe([
      ...made.flatMap((node) => componentNeeds(node.arguments, where.topLevel)),
      ...built.flatMap(({ needs }) => needs.filter((need) => !beside.includes(need))),
    ]),
    gives: beside,
    layers: built.flatMap(({ layers }) => layers),
    uses: usesIn(init, name),
  })
}

const partOf = (where: Where, name: string, init: unknown): Option.Option<Part> =>
  Option.orElse(madeOf(where, name, init), () => builtOf(where, name, init))

const factsOf = (file: string, source: string, known: ReadonlySet<string>): Facts => {
  const { program } = parseSync(file, source)
  const nodes = everyNode(program)
  const topLevel = atTopLevel(program.body)
  const declarators = nodes.flatMap((node) => (isDeclared(node) ? [node] : []))
  const declared = new Map(declarators.map((node) => [node.id.name, node.init] as const))
  const parts = new Map(
    declarators.flatMap((node) =>
      Option.toArray(partOf({ file, source, topLevel }, node.id.name, node.init)).map(
        (part) => [part.name, part] as const,
      ),
    ),
  )
  const mounts = nodes.flatMap((node) => {
    if (!isMount(node)) return []

    const [component, options] = node.arguments

    return options.properties.flatMap((option) =>
      isLayerOption(option) ? [{ name: component.name, layer: option.value }] : [],
    )
  })

  return { file, source, declared, imports: importsOf(file, nodes, known), parts, mounts }
}

type World = ReadonlyMap<string, Facts>

const factsIn = (world: World, file: string): Option.Option<Facts> =>
  Option.fromUndefinedOr(world.get(file))

const partNamed = (world: World, file: string, name: string): Option.Option<Part> =>
  Option.flatMap(factsIn(world, file), (facts) =>
    Option.orElse(Option.fromUndefinedOr(facts.parts.get(name)), () =>
      Option.flatMap(Option.fromUndefinedOr(facts.imports.get(name)), (imported) =>
        partNamed(world, imported.file, imported.name),
      ),
    ),
  )

const declaredNamed = (
  world: World,
  file: string,
  name: string,
): Option.Option<{ readonly file: string; readonly init: unknown }> =>
  Option.flatMap(factsIn(world, file), (facts) =>
    facts.declared.has(name)
      ? Option.some({ file, init: facts.declared.get(name) })
      : Option.flatMap(Option.fromUndefinedOr(facts.imports.get(name)), (imported) =>
          declaredNamed(world, imported.file, imported.name),
        ),
  )

const providedBy = (
  world: World,
  file: string,
  layer: unknown,
  followed: ReadonlySet<string>,
): ReadonlyArray<string> =>
  everyNode(layer).flatMap((node) => {
    if (!isName(node) || followed.has(`${file}#${node.name}`)) return []

    const named = isCapital(node.name) ? [node.name] : []

    return Option.match(declaredNamed(world, file, node.name), {
      onNone: () => named,
      onSome: (found) => [
        ...named,
        ...providedBy(
          world,
          found.file,
          found.init,
          new Set([...followed, `${file}#${node.name}`, `${found.file}#${node.name}`]),
        ),
      ],
    })
  })

const givenBy = (world: World, part: Part): ReadonlyArray<string> =>
  part.layers.flatMap((layer) => providedBy(world, part.file, layer, new Set()))

const covered = (need: string, provided: ReadonlySet<string>): boolean =>
  provided.has(need) || [...provided].some((given) => need.startsWith(`${given}.`))

const locate = (source: string, offset: number) => {
  const before = source.slice(0, offset)

  return { line: before.split("\n").length, column: offset - before.lastIndexOf("\n") }
}

const reported = (
  parent: Part,
  use: Use,
  child: Part,
  missing: ReadonlyArray<string>,
): Unprovided => {
  const what = Diagnostics.all.SPAR_CHILD_NEEDS_A_SERVICE

  return {
    rule: "child-needs-a-service",
    code: "SPAR_CHILD_NEEDS_A_SERVICE",
    message: `${child.name}, drawn in ${parent.name}, needs ${missing.join(", ")}. ${what.what} ${what.fix}`,
    file: parent.file,
    ...locate(parent.source, use.at),
  }
}

const walked = (
  world: World,
  part: Part,
  provided: ReadonlySet<string>,
  visited: ReadonlySet<string>,
): ReadonlyArray<Unprovided> => {
  const around = new Set([...provided, ...part.gives, ...givenBy(world, part)])

  return Array.dedupeWith(
    part.uses.flatMap((use) =>
      Option.toArray(
        Option.map(partNamed(world, part.file, use.name), (child) => ({ use, child })),
      ),
    ),
    (left, right) => left.child === right.child,
  ).flatMap(({ use, child }) => {
    const key = `${child.file}#${child.name}`
    if (visited.has(key)) return []

    const inChild = new Set([...around, ...givenBy(world, child)])
    const missing = child.needs.filter(
      (need) => Option.isNone(partNamed(world, child.file, need)) && !covered(need, inChild),
    )
    const here = missing.length === 0 ? [] : [reported(part, use, child, missing)]

    return [...here, ...walked(world, child, around, new Set([...visited, key]))]
  })
}

export const unprovided = (sources: ReadonlyArray<Source>): ReadonlyArray<Unprovided> => {
  const known = new Set(sources.map((source) => source.file))
  const world: World = new Map(
    sources.map((source) => [source.file, factsOf(source.file, source.source, known)] as const),
  )

  const found = [...world.values()].flatMap((facts) =>
    facts.mounts.flatMap((mount) =>
      Option.match(partNamed(world, facts.file, mount.name), {
        onNone: () => [],
        onSome: (top) =>
          walked(
            world,
            top,
            new Set(providedBy(world, facts.file, mount.layer, new Set())),
            new Set([`${top.file}#${top.name}`]),
          ),
      }),
    ),
  )

  return Array.dedupeWith(
    found,
    (left, right) =>
      left.file === right.file && left.line === right.line && left.message === right.message,
  )
}
