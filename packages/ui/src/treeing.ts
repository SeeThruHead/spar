export type Node = {
  readonly value: string
  readonly label: string
  readonly children?: ReadonlyArray<Node>
}

export type Flat = {
  readonly value: string
  readonly label: string
  readonly level: number
  readonly parent: string | null
  readonly ancestors: ReadonlyArray<string>
  readonly hasChildren: boolean
  readonly firstChild: string | null
  readonly setSize: number
  readonly posInSet: number
}

const childrenOf = (node: Node): ReadonlyArray<Node> => node.children ?? []

export const flatten = (
  nodes: ReadonlyArray<Node>,
  ancestors: ReadonlyArray<string> = [],
): ReadonlyArray<Flat> =>
  nodes.flatMap((node, index) => [
    {
      value: node.value,
      label: node.label,
      level: ancestors.length + 1,
      parent: ancestors.at(-1) ?? null,
      ancestors,
      hasChildren: childrenOf(node).length > 0,
      firstChild: childrenOf(node)[0]?.value ?? null,
      setSize: nodes.length,
      posInSet: index + 1,
    },
    ...flatten(childrenOf(node), [...ancestors, node.value]),
  ])

export const visibleOf = (
  flat: ReadonlyArray<Flat>,
  expanded: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  flat
    .filter((node) => node.ancestors.every((ancestor) => expanded.includes(ancestor)))
    .map((node) => node.value)

export const rangeOf = (
  visible: ReadonlyArray<string>,
  from: string,
  to: string,
): ReadonlyArray<string> => {
  const start = visible.indexOf(from)
  const end = visible.indexOf(to)
  if (start < 0) return [to]

  return visible.slice(Math.min(start, end), Math.max(start, end) + 1)
}

export const toggled = (values: ReadonlyArray<string>, value: string): ReadonlyArray<string> =>
  values.includes(value) ? values.filter((kept) => kept !== value) : [...values, value]

export const tabStop = (
  flat: ReadonlyArray<Flat>,
  visible: ReadonlyArray<string>,
  active: string,
): string => {
  const ancestors = flat.find((node) => node.value === active)?.ancestors ?? []
  const seen = [active, ...ancestors.toReversed()].find((value) => visible.includes(value))

  return seen ?? visible[0] ?? ""
}
