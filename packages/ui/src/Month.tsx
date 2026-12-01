import type { Month } from "./headless/month.ts"

export const MonthView = (props: {
  readonly title: string
  readonly group: Month["group"]
  readonly heading: Month["heading"]
  readonly grid: Month["grid"]
  readonly previous: Month["previous"]
  readonly next: Month["next"]
  readonly weekdays: Month["weekdays"]
  readonly weeks: Month["weeks"]
}) => (
  <div use={props.group} class="spar-calendar">
    <p class="spar-calendar-head">
      <button use={props.previous} class="spar-button spar-quiet">
        ‹
      </button>
      <span use={props.heading} class="spar-calendar-title">
        {props.title}
      </span>
      <button use={props.next} class="spar-button spar-quiet">
        ›
      </button>
    </p>
    <table use={props.grid}>
      <thead>
        <tr>
          {props.weekdays.map(({ long, short }) => (
            <th key={long} scope="col" abbr={long}>
              {short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {props.weeks.map((week) => (
          <tr key={week.first}>
            {week.days.map((cell) => (
              <td key={cell.index} use={cell.cell}>
                <button
                  use={cell.day}
                  class={{ "spar-day": true, "spar-day-outside": cell.outside }}
                >
                  {cell.text}
                </button>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)
