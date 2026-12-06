import { Effect, Schema, pipe } from "effect"
import { Reactive, UiState, View } from "spar"
import type { Element, Part } from "spar"
import * as Headless from "../src/headless/index.ts"

const OwnRowView = (props: { readonly part: Part.Part; readonly text: string }) => (
  <p use={props.part}>{props.text}</p>
)

const rowHeight = 10

const OwnRow = Effect.fn("OwnRow")(
  function* (props: { readonly entry: Reactive.Reactive<Headless.VirtualList.Entry<string>> }) {
    return yield* Effect.succeed({
      part: Headless.VirtualList.row(props.entry, rowHeight),
      text: Reactive.map(props.entry, ({ item }) => item),
    })
  },
  Effect.map(View.of(OwnRowView)),
)

const names = Array.from({ length: 1000 }, (_, index) => `Row ${index + 1}`)

export const OwnVirtual = Effect.fn("OwnVirtual")(
  function* () {
    const { entries, ...parts } = yield* Headless.VirtualList.make({
      label: "Names",
      items: Reactive.succeed(names),
      height: 100,
      rowHeight,
    })
    const rows: Element = yield* pipe(
      entries,
      Reactive.mapBy(
        ({ item }: Headless.VirtualList.Entry<string>) => item,
        OwnRow,
        (entry) => ({ entry }),
      ),
    )

    return { parts, rows }
  },
  Effect.map((props) => (
    <section use={props.parts.region}>
      <div use={props.parts.space}>
        <article use={props.parts.list}>{props.rows}</article>
      </div>
    </section>
  )),
)

export const OwnToasts = Effect.fn("OwnToasts")(
  function* () {
    const { show } = yield* Headless.Toast.Toasts
    const parts = yield* Headless.Toast.make

    return { ...parts, onShow: show({ message: "Saved", tone: "success" }) }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button onClick={props.onShow}>Save</button>
        <aside use={props.viewport}>
          {props.showing.map((toast) => (
            <p key={toast.id}>
              {toast.message}
              <button use={props.dismiss(toast.id)}>Away</button>
            </p>
          ))}
        </aside>
      </main>
    )),
  ),
)

const pages = 5

export const OwnPages = Effect.fn("OwnPages")(
  function* () {
    const page = yield* UiState.make("page", Schema.Int, 1)

    return { page: UiState.value(page), onPage: (next: number) => UiState.set(page, next) }
  },
  Effect.map(
    View.of(({ page, onPage }) => (
      <nav use={Headless.Pagination.nav("Pages")}>
        <button use={Headless.Pagination.previous({ page, pages, onPage })}>Back</button>
        {Headless.Pagination.stepsOf(page, pages).map((step) => (
          <button key={step.key} use={Headless.Pagination.to(step, { page, pages, onPage })}>
            {step.page}
          </button>
        ))}
        <button use={Headless.Pagination.next({ page, pages, onPage })}>On</button>
        <i use={Headless.Progress.part({ label: "Read", value: page, max: pages })}>
          <b use={Headless.Progress.bar({ value: page, max: pages })} />
        </i>
      </nav>
    )),
  ),
)
