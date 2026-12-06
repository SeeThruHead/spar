import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

type Setup = {
  readonly type?: Headless.ScrollArea.Type
  readonly scrollbars?: Headless.ScrollArea.Bars
  readonly silent?: boolean
  readonly stick?: boolean
}

export const Area = (setup: Setup) =>
  Effect.fn("Area")(
    function* () {
      const edges = yield* UiState.make("edges", Schema.String, "")
      const moved = yield* UiState.make("moved", Schema.String, "")
      const told = {
        onScrollPositionChange: ({ x, y }: Headless.ScrollArea.Position) =>
          UiState.set(moved, `${x} ${y}`),
        onReached: (edge: Headless.ScrollArea.Edge) =>
          UiState.update(edges, (now) => `${now} ${edge}`.trim()),
      }
      const area = yield* Headless.ScrollArea.make({
        ...(setup.type === undefined ? {} : { type: setup.type }),
        ...(setup.scrollbars === undefined ? {} : { scrollbars: setup.scrollbars }),
        ...(setup.silent === true ? {} : { ...told, scrollHideDelay: 30 }),
        ...(setup.stick === undefined ? {} : { stickToEnd: setup.stick }),
        label: "Log",
      })

      return {
        area,
        visible: Reactive.map(area.visible("y"), String),
        overflow: Reactive.map(area.overflowing("x"), String),
        cornerSize: Reactive.map(area.cornerSize, String),
        pinned: Reactive.map(area.pinned, String),
        edges: UiState.value(edges),
        moved: UiState.value(moved),
      }
    },
    Effect.map(
      View.of(({ area, visible, overflow, cornerSize, pinned, edges, moved }) => (
        <main>
          <div aria-label="Root" use={area.root}>
            <div use={area.viewport}>
              <div use={area.content}>lines</div>
            </div>
            <div aria-label="Vertical" use={area.scrollbar("y")}>
              <div aria-label="Thumb" use={area.thumb("y")} />
            </div>
            <div aria-label="Horizontal" use={area.scrollbar("x")}>
              <div aria-label="Across" use={area.thumb("x")} />
            </div>
            <div aria-label="Corner" use={area.corner} />
          </div>
          <output aria-label="Visible">{visible}</output>
          <output aria-label="Overflow across">{overflow}</output>
          <output aria-label="Corner size">{cornerSize}</output>
          <output aria-label="Pinned">{pinned}</output>
          <button onClick={area.pin}>Latest</button>
          <output aria-label="Edges">{edges}</output>
          <output aria-label="Moved">{moved}</output>
        </main>
      )),
    ),
  )
