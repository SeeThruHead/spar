export type Step = {
  readonly number: number
  readonly text: string
}

export type TokenKind = "keyword" | "string" | "call" | "type" | "number" | "plain"

export type Token = {
  readonly id: string
  readonly kind: TokenKind
  readonly text: string
}

export type Piece = {
  readonly title: string
  readonly file: string
  readonly steps: ReadonlyArray<number>
  readonly code: string
}

export const steps: ReadonlyArray<Step> = [
  { number: 1, text: "You press Reserve" },
  { number: 2, text: "Shopper entity asks Stock" },
  { number: 3, text: "A frame goes over the WebSocket" },
  { number: 4, text: "Stock entity reserves one" },
  { number: 5, text: "The reply comes back" },
  { number: 6, text: "Basket store updates, saved to IndexedDB" },
  { number: 7, text: "The view redraws" },
]

export const pieces: ReadonlyArray<Piece> = [
  {
    title: "The server's entity",
    file: "src/Stock.ts",
    steps: [4],
    code: [
      'export const Stock = Entity.make("Stock", [',
      '  Rpc.make("Count", { success: Schema.Int }),',
      '  Rpc.make("Reserve", { success: Schema.Int, error: SoldOut }),',
      '  Rpc.make("Restock", { success: Schema.Int }),',
      "])",
    ].join("\n"),
  },
  {
    title: "Shopper calls Stock",
    file: "src/Shopper.ts",
    steps: [2, 3, 5],
    code: [
      "Reserve: ({ payload: { sku } }) =>",
      "  stock(sku)",
      "    .Reserve()",
      "    .pipe(",
      "      Effect.flatMap((left) => basket.commands.reserved({ sku, left })),",
      '      Effect.catchTag("SoldOut", () => basket.commands.soldOut(sku)),',
      "      Effect.orDie,",
      "    ),",
    ].join("\n"),
  },
  {
    title: "The store",
    file: "src/Basket.ts",
    steps: [6],
    code: [
      "reserved: Store.action(Left, (state: State, { sku, left }): State => ({",
      "  taken: plus(state.taken, sku),",
      "  left: { ...state.left, [sku]: left },",
      "  asking: null,",
      "  soldOut: null,",
      "})),",
    ].join("\n"),
  },
]

const pattern =
  /(?<string>"[^"]*")|(?<keyword>\b(?:export|const|null)\b)|(?<call>\b[A-Za-z_]\w*(?=\())|(?<type>\b[A-Z]\w*)|(?<number>\b\d+\b)|(?<plain>[^"\w]+|\w+)/g

const kinds: ReadonlyArray<TokenKind> = ["string", "keyword", "call", "type", "number"]

const kindOf = (groups: Record<string, string | undefined>): TokenKind =>
  kinds.find((kind) => groups[kind] !== undefined) ?? "plain"

export const tokens = (code: string): ReadonlyArray<Token> =>
  Array.from(code.matchAll(pattern), (match, index) => ({
    id: String(index),
    kind: kindOf(match.groups ?? {}),
    text: match[0],
  }))
