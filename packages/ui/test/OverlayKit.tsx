import { Schema } from "effect"
import { Component, Props } from "spar"
import { Tooltip } from "../src/index.ts"

export const OverlayKitView = Component.make(
  {
    remove: Tooltip.Tooltip,
    archive: Tooltip.Tooltip,
    popover: Props.Element,
    size: Props.Element,
    colour: Props.Element,
    fruit: Props.Element,
    chosen: Props.Reactive(Schema.String),
    picked: Props.Reactive(Schema.String),
  },
  function OverlayKitView({ remove, archive, popover, size, colour, fruit, chosen, picked }) {
    return (
      <main>
        <button type="button" {...remove.trigger}>
          Delete
        </button>
        {remove.bubble}
        <button type="button" {...archive.trigger}>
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
  },
)
