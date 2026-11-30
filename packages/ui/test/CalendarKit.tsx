import { Reactive } from "spar"
import type { Element } from "spar"

export const CalendarKitView = ({
  calendar,
  day,
}: {
  readonly calendar: Element
  readonly day: Reactive.Reactive<string>
}) => (
  <main>
    {calendar}
    <output aria-label="Picked day">{day}</output>
  </main>
)
