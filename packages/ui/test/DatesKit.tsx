import { Effect, pipe, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Held } from "spar"
import { Calendar, DateField, DatePicker, DateRangePicker } from "../src/index.ts"
import * as Headless from "../src/headless/index.ts"

const OwnMonth = Effect.fn("OwnMonth")(
  function* ({ day }: { readonly day: Held.Given<string> | null }) {
    return yield* Headless.Calendar.make({ label: "Own", autoFocus: false, value: day })
  },
  Effect.map(
    View.of((props) => (
      <section use={props.group}>
        <h2 use={props.heading}>{props.title}</h2>
        <button use={props.previous}>Back</button>
        <button use={props.next}>On</button>
        <div use={props.grid}>
          {props.weeks.map((week) => (
            <div key={week.first} role="row">
              {week.days.map((cell) => (
                <div key={cell.index} use={cell.cell}>
                  <button use={cell.day}>{cell.text}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
        <output aria-label="picked">{props.value}</output>
      </section>
    )),
  ),
)

const OwnPanel = pipe(
  Effect.fn("OwnDatePanel")(
    function* ({ picker }: { readonly picker: Headless.DatePicker.DatePicker }) {
      return { popup: yield* Headless.DatePicker.popup(picker), day: picker.day }
    },
    Effect.map((props) => (
      <aside use={props.popup}>
        <OwnMonth day={props.day} />
      </aside>
    )),
    Props.of({ picker: Headless.DatePicker.DatePicker }),
  ),
  View.portal,
)

export const OwnDates = Effect.fn("OwnDates")(
  function* () {
    const picker = yield* Headless.DatePicker.make({
      label: "Due",
      name: "due",
      placeholder: "Pick a date",
      value: null,
      open: null,
    })
    const field = yield* Headless.DateField.make({
      id: "born",
      name: "born",
      locale: "en-GB",
      value: null,
    })

    return { picker, open: picker.open, field }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button use={props.picker.trigger}>{props.picker.text}</button>
        <input use={props.picker.field} />
        {props.open ? <OwnPanel picker={props.picker} /> : null}
        <label use={props.field.label}>Born</label>
        <input use={props.field.input} />
        <input use={props.field.field} />
        <p use={props.field.hint}>{props.field.pattern}</p>
        <p use={props.field.alert}>{props.field.problem}</p>
      </main>
    )),
  ),
)

export const OwnCalendar = Effect.fn("OwnCalendar")(
  function* () {
    return yield* Effect.succeed({ day: null })
  },
  Effect.map((props) => (
    <main>
      <OwnMonth day={props.day} />
    </main>
  )),
)

const noOpen = { refusesOpen: false, refusesValue: true }

export const RefusedDates = Effect.fn("RefusedDates")(
  function* ({ refusesOpen, refusesValue }: typeof noOpen) {
    const day = yield* UiState.make("day", Schema.String, "2026-02-03")
    const days = yield* UiState.make("days", Headless.RangeCalendar.DateRange, {
      start: "2026-02-03",
      end: "2026-02-05",
    })
    const shown = yield* UiState.make("shown", Schema.Boolean, false)
    const asked = yield* UiState.make("asked", Schema.String, "")
    const open: Held.Given<boolean> = {
      value: shown,
      onAsk: (next, reason) => [
        UiState.update(asked, (now) => `${now}${next} ${reason}, `),
        refusesOpen && !next ? [] : UiState.set(shown, next),
      ],
    }

    return {
      day,
      days,
      open,
      asked,
      onDay: (next: string) => (refusesValue ? [] : UiState.set(day, next)),
      onDays: (next: Headless.RangeCalendar.DateRange) =>
        refusesValue ? [] : UiState.set(days, next),
    }
  },
  Effect.map((props) => (
    <main>
      <DatePicker
        label="Due"
        name="due"
        value={props.day}
        onChange={props.onDay}
        open={props.open}
      />
      <DateRangePicker label="Away" name="away" value={props.days} onChange={props.onDays} />
      <DateField
        id="born"
        label="Born"
        name="born"
        locale="en-GB"
        value={props.day}
        onChange={props.onDay}
      />
      <Calendar label="Plain" value={props.day} autoFocus={false} onChange={props.onDay} />
      <output aria-label="asked">{props.asked}</output>
    </main>
  )),
)
