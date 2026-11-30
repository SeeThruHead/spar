import { Handle, Reactive } from "spar"
import type { Action, Element, Handler } from "spar"

export const CalendarDayView = (props: {
  readonly handle: Handle.Handle
  readonly day: Reactive.Reactive<string>
  readonly title: Reactive.Reactive<string>
  readonly outside: Reactive.Reactive<boolean>
  readonly selected: Reactive.Reactive<boolean>
  readonly tabIndex: Reactive.Reactive<number>
  readonly onPick: Action
  readonly onKey: Handler<HTMLElementEventMap["keydown"]>
}) => (
  <td role="gridcell" aria-selected={props.selected}>
    <button
      ref={props.handle}
      type="button"
      class={{ "spar-day": true, "spar-day-outside": props.outside }}
      aria-label={props.title}
      tabIndex={props.tabIndex}
      onClick={props.onPick}
      onKeydown={props.onKey}
    >
      {props.day}
    </button>
  </td>
)

export const CalendarWeekView = ({ days }: { readonly days: ReadonlyArray<Element> }) => (
  <tr>{days}</tr>
)

export const CalendarView = (props: {
  readonly label: string
  readonly title: Reactive.Reactive<string>
  readonly weeks: ReadonlyArray<Element>
  readonly onPrevious: Action
  readonly onNext: Action
}) => (
  <div class="spar-calendar" role="group" aria-label={props.label}>
    <p class="spar-calendar-head">
      <button
        type="button"
        class="spar-button spar-quiet"
        aria-label="Previous month"
        onClick={props.onPrevious}
      >
        ‹
      </button>
      <span class="spar-calendar-title" aria-live="polite">
        {props.title}
      </span>
      <button
        type="button"
        class="spar-button spar-quiet"
        aria-label="Next month"
        onClick={props.onNext}
      >
        ›
      </button>
    </p>
    <table role="grid" aria-label={props.title}>
      <thead>
        <tr>
          <th scope="col" abbr="Sunday">
            Su
          </th>
          <th scope="col" abbr="Monday">
            Mo
          </th>
          <th scope="col" abbr="Tuesday">
            Tu
          </th>
          <th scope="col" abbr="Wednesday">
            We
          </th>
          <th scope="col" abbr="Thursday">
            Th
          </th>
          <th scope="col" abbr="Friday">
            Fr
          </th>
          <th scope="col" abbr="Saturday">
            Sa
          </th>
        </tr>
      </thead>
      <tbody>{props.weeks}</tbody>
    </table>
  </div>
)
