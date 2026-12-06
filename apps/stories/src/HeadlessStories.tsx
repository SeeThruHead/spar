import { Effect, Schema, pipe } from "effect"
import { Props, Reactive, UiState, View } from "spar"
import type { Held } from "spar"
import { Popover } from "@spar/ui"
import * as Headless from "@spar/ui/headless"
import { TextView } from "./StoryViews.tsx"

const drawText = (text: string) => <TextView text={text} />

const OwnPanel = pipe(
  Effect.fn("OwnPanel")(
    function* ({ popover }: { readonly popover: Headless.Popover.Popover }) {
      return { popup: yield* Headless.Popover.popup(popover, { label: "Notes" }) }
    },
    Effect.map(({ popup }) => (
      <aside use={popup} class="own-panel">
        Styled by this page alone.
      </aside>
    )),
    Props.of({ popover: Headless.Popover.Popover }),
  ),
  View.portal,
)

export const HeadlessStory = Effect.fn("HeadlessStory")(
  function* () {
    const popover = yield* Headless.Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Headless</h1>
        <button use={props.popover.trigger} class="own-button">
          Notes
        </button>
        {props.open ? <OwnPanel popover={props.popover} /> : null}
      </section>
    )),
  ),
)

export const FocusTrapStory = Effect.fn("FocusTrapStory")(
  function* () {
    return yield* Headless.FocusTrap.make({ active: Reactive.succeed(true) })
  },
  Effect.map(
    View.of((trap) => (
      <section>
        <h1>Focus trap</h1>
        <div use={trap.root} class="own-panel">
          <button class="own-button">First</button>
          <button class="own-button">Last</button>
        </div>
      </section>
    )),
  ),
)

const Kept = Schema.Struct({
  box: Schema.Boolean,
  letter: Schema.String,
  size: Schema.String,
  level: Schema.String,
  shown: Schema.Boolean,
})

const first: typeof Kept.Type = { box: false, letter: "a", size: "s", level: "3", shown: false }

export const ControlledStory = Effect.fn("ControlledStory")(
  function* () {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const closable = yield* UiState.make("closable", Schema.Boolean, false)
    const asked = yield* UiState.make("asked", Schema.String, "nothing")
    const kept = yield* UiState.make("kept", Kept, first)
    const given: Held.Given<boolean> = {
      value: open,
      onAsk: (next, reason) => [
        UiState.set(asked, `${next} ${reason}`),
        Effect.map(closable.get, (free) => (next || free ? UiState.set(open, next) : [])),
      ],
    }

    return {
      given,
      asked,
      kept: UiState.value(kept),
      content: drawText("It closes when it may."),
      closable: UiState.value(closable),
      onClosable: UiState.update(closable, (free) => !free),
      onRefuse: UiState.set(asked, "a control"),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Controlled</h1>
        <Popover label="Held open" text="Held open" content={props.content} open={props.given} />
        <label>
          <input type="checkbox" checked={props.closable} onChange={props.onClosable} />
          May close
        </label>
        <fieldset>
          <legend>Refused</legend>
          <label>
            <input type="checkbox" checked={props.kept.box} onChange={props.onRefuse} />
            Box
          </label>
          <label>
            <input
              type="radio"
              name="letter"
              checked={props.kept.letter === "a"}
              onChange={props.onRefuse}
            />
            Letter A
          </label>
          <label>
            <input
              type="radio"
              name="letter"
              checked={props.kept.letter === "b"}
              onChange={props.onRefuse}
            />
            Letter B
          </label>
          <label>
            Size
            <select value={props.kept.size} onChange={props.onRefuse}>
              <option value="s">Small</option>
              <option value="l">Large</option>
            </select>
          </label>
          <label>
            Level
            <input type="range" min="0" max="9" value={props.kept.level} onInput={props.onRefuse} />
          </label>
          <details open={props.kept.shown}>
            <summary>Details</summary>
            <p>Never shown.</p>
          </details>
        </fieldset>
        <p>
          Last asked: <output aria-label="Last asked">{props.asked}</output>
        </p>
      </section>
    )),
  ),
)
