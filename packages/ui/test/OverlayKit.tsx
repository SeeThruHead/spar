import { Reactive } from "spar"
import type { Element } from "spar"
import { Tooltip } from "../src/index.ts"

export const OverlayKitView = ({
  remove,
  archive,
  popover,
  size,
  colour,
  fruit,
  chosen,
  picked,
}: {
  readonly remove: Tooltip.Tooltip
  readonly archive: Tooltip.Tooltip
  readonly popover: Element
  readonly size: Element
  readonly colour: Element
  readonly fruit: Element
  readonly chosen: Reactive.Reactive<string>
  readonly picked: Reactive.Reactive<string>
}) => (
  <main>
    <button type="button" use={remove.trigger}>
      Delete
    </button>
    {remove.bubble}
    <button type="button" use={archive.trigger}>
      Archive
    </button>
    {archive.bubble}
    {popover}
    {size}
    {colour}
    <output aria-label="Chosen size">{chosen}</output>
    {fruit}
    <output aria-label="Picked fruit">{picked}</output>
  </main>
)
