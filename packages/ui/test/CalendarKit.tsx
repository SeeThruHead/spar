import { Schema } from "effect"
import { Component, Props } from "spar"

export const CalendarKitView = Component.make(
  { calendar: Props.Element, day: Props.Reactive(Schema.String) },
  function CalendarKitView({ calendar, day }) {
    return (
      <main>
        {calendar}
        <output aria-label="Picked day">{day}</output>
      </main>
    )
  },
)
