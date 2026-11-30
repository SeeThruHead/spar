import { Effect, Schema } from "effect"
import { Form, Reactive, UiState, View } from "spar"
import {
  Autocomplete,
  CheckboxGroup,
  DateField,
  Field,
  Fieldset,
  FormRoot,
  Input,
  Meter,
  OTPField,
  Separator,
  SubmitButton,
  TextField,
} from "@spar/ui"

export const MeterStory = () => (
  <section>
    <h1>Meter</h1>
    <Meter label="Disk used" value={30} min={0} max={50} text="30 of 50 GB" />
  </section>
)

export const SeparatorStory = () => (
  <section>
    <h1>Separator</h1>
    <p>Above the line</p>
    <Separator isVertical={false} />
    <p>Below the line</p>
  </section>
)

export const FieldStory = Effect.fn("FieldStory")(
  function* () {
    const name = yield* UiState.make("name", Schema.String, "")

    return { name, typed: UiState.value(name) }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Field and input</h1>
        <Field
          id="nickname"
          label="Nickname"
          hint="At least two letters"
          problem={props.typed.length === 1 ? "Two letters or more" : ""}
        >
          <Input
            id="nickname"
            name="nickname"
            type="text"
            value={props.name}
            placeholder="Ada"
            disabled={false}
            invalid={props.typed.length === 1}
          />
        </Field>
      </section>
    )),
  ),
)

export const FieldsetStory = Effect.fn("FieldsetStory")(
  function* () {
    const company = yield* UiState.make("company", Schema.String, "")
    const locked = yield* UiState.make("locked", Schema.Boolean, false)

    return {
      company,
      locked: UiState.value(locked),
      onLock: UiState.update(locked, (now) => !now),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Fieldset</h1>
        <Fieldset legend="Billing details" disabled={props.locked}>
          <Field id="company" label="Company" hint="Its legal name" problem="">
            <Input
              id="company"
              name="company"
              type="text"
              value={props.company}
              placeholder=""
              disabled={false}
              invalid={false}
            />
          </Field>
        </Fieldset>
        <p>
          <button type="button" class="spar-button" onClick={props.onLock}>
            Lock or unlock
          </button>
        </p>
      </section>
    )),
  ),
)

const Account = Schema.Struct({
  email: Schema.String.check(Schema.makeFilter((text) => text !== "" || "Enter an email")),
  city: Schema.String.check(Schema.makeFilter((text) => text !== "" || "Enter a city")),
})

export const FormStory = Effect.fn("FormStory")(
  function* () {
    const form = yield* Form.make(Account, { email: "", city: "" })
    const saved = yield* UiState.make("saved", Schema.String, "nothing")

    return {
      email: form.field("email"),
      city: form.field("city"),
      busy: form.submitting,
      saved,
      onSubmit: form.submitThen(() => Effect.void, UiState.set(saved, "your account")),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Form</h1>
      <FormRoot label="Account" busy={props.busy} onSubmit={props.onSubmit}>
        <div>
          <TextField
            id="email"
            label="Email"
            hint="For receipts"
            type="email"
            field={props.email}
          />
          <TextField id="city" label="City" hint="For delivery" type="text" field={props.city} />
          <SubmitButton label="Save account" busy={false} />
        </div>
      </FormRoot>
      <p>
        Saved: <output aria-label="Saved">{props.saved}</output>
      </p>
    </section>
  )),
)

export const CheckboxGroupStory = Effect.fn("CheckboxGroupStory")(
  function* () {
    const picked = yield* UiState.make("picked", Schema.Array(Schema.String), ["basil"])

    return { picked, shown: Reactive.map(picked, (now) => now.join(", ")) }
  },
  Effect.map((props) => (
    <section>
      <h1>Checkbox group</h1>
      <CheckboxGroup
        id="toppings"
        label="Toppings"
        all="All toppings"
        choices={[
          { value: "basil", label: "Basil" },
          { value: "capers", label: "Capers" },
          { value: "olives", label: "Olives" },
        ]}
        value={props.picked}
        onChange={(picked) => UiState.set(props.picked, picked)}
      />
      <p>
        Picked: <output aria-label="Picked">{props.shown}</output>
      </p>
    </section>
  )),
)

export const OTPFieldStory = Effect.fn("OTPFieldStory")(
  function* () {
    const code = yield* UiState.make("code", Schema.String, "")
    const done = yield* UiState.make("done", Schema.String, "nothing yet")

    return { code, done, onComplete: (given: string) => UiState.set(done, given) }
  },
  Effect.map((props) => (
    <section>
      <h1>One-time code</h1>
      <OTPField
        id="code"
        label="Code from the app"
        name="code"
        length={6}
        kind="digits"
        value={props.code}
        onComplete={props.onComplete}
      />
      <p>
        Given: <output aria-label="Given">{props.done}</output>
      </p>
    </section>
  )),
)

export const DateFieldStory = Effect.fn("DateFieldStory")(
  function* () {
    const day = yield* UiState.make("day", Schema.String, "2026-11-30")

    return { day }
  },
  Effect.map((props) => (
    <section>
      <h1>Date field</h1>
      <DateField
        id="born"
        label="Born"
        name="born"
        locale="en-GB"
        value={props.day}
        onChange={(day) => UiState.set(props.day, day)}
      />
      <p>
        Kept: <output aria-label="Kept">{props.day}</output>
      </p>
    </section>
  )),
)

export const AutocompleteStory = Effect.fn("AutocompleteStory")(
  function* () {
    const city = yield* UiState.make("city", Schema.String, "")

    return { city }
  },
  Effect.map((props) => (
    <section>
      <h1>Autocomplete</h1>
      <Autocomplete
        label="City"
        name="city"
        suggestions={["Paris", "Parma", "Prague", "Porto"]}
        value={props.city}
      />
      <p>
        Chosen: <output aria-label="Chosen">{props.city}</output>
      </p>
    </section>
  )),
)
