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
} from "../src/index.ts"

export const Measures = Effect.fn("Measures")(
  function* () {
    const used = yield* UiState.make("used", Schema.Int, 30)

    return { used: UiState.value(used), onFill: UiState.set(used, 900) }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Meter label="Disk" value={props.used} min={10} max={50} text={`${props.used} GB`} />
        <Separator isVertical={false} />
        <button onClick={props.onFill}>Fill</button>
        <Separator isVertical={true} />
      </main>
    )),
  ),
)

export const Named = Effect.fn("Named")(
  function* () {
    const name = yield* UiState.make("name", Schema.String, "")
    const locked = yield* UiState.make("locked", Schema.Boolean, false)

    return {
      name,
      typed: UiState.value(name),
      locked: UiState.value(locked),
      onLock: UiState.update(locked, (now) => !now),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Fieldset legend="You" disabled={props.locked}>
          <Field
            id="name"
            label="Name"
            hint="As it should appear"
            problem={props.typed === "x" ? "Longer than that" : ""}
          >
            <Input
              id="name"
              name="who"
              type="text"
              value={props.name}
              placeholder="Ada"
              disabled={false}
              invalid={props.typed === "x"}
            />
          </Field>
        </Fieldset>
        <button onClick={props.onLock}>Lock</button>
        <output aria-label="Typed">{props.typed}</output>
      </main>
    )),
  ),
)

const Account = Schema.Struct({
  email: Schema.String.check(Schema.makeFilter((text) => text !== "" || "Enter an email")),
  city: Schema.String.check(Schema.makeFilter((text) => text !== "" || "Enter a city")),
})

export const Signup = Effect.fn("Signup")(
  function* () {
    const form = yield* Form.make(Account, { email: "", city: "" })
    const saved = yield* UiState.make("saved", Schema.String, "nothing")

    return {
      email: form.field("email"),
      city: form.field("city"),
      busy: form.submitting,
      saved,
      onSubmit: form.submitThen(
        ({ city }) =>
          Effect.andThen(
            Effect.sleep("20 millis"),
            city === "Atlantis"
              ? Effect.fail(new Form.Rejected({ message: "", fields: { city: "Not found" } }))
              : Effect.void,
          ),
        UiState.set(saved, "saved"),
      ),
    }
  },
  Effect.map((props) => (
    <main>
      <FormRoot label="Sign up" busy={props.busy} onSubmit={props.onSubmit}>
        <div>
          <TextField id="email" label="Email" hint="" type="text" field={props.email} />
          <TextField id="city" label="City" hint="" type="text" field={props.city} />
          <SubmitButton label="Send" busy={false} />
        </div>
      </FormRoot>
      <output aria-label="Saved">{props.saved}</output>
    </main>
  )),
)

const toppings = [
  { value: "a", label: "Anchovy" },
  { value: "b", label: "Basil" },
  { value: "c", label: "Caper" },
]

export const Toppings = Effect.fn("Toppings")(
  function* () {
    const picked = yield* UiState.make("picked", Schema.Array(Schema.String), ["b"])

    return { picked, shown: Reactive.map(picked, (now) => now.join(" ")) }
  },
  Effect.map((props) => (
    <main>
      <CheckboxGroup
        id="toppings"
        label="Toppings"
        all="Everything"
        choices={toppings}
        value={props.picked}
        onChange={(picked) => UiState.set(props.picked, picked)}
      />
      <CheckboxGroup
        id="plain"
        label="Plain"
        all={null}
        choices={[{ value: "z", label: "Zest" }]}
        value={props.picked}
        onChange={(picked) => UiState.set(props.picked, picked)}
      />
      <output aria-label="Picked">{props.shown}</output>
    </main>
  )),
)

export const Code = Effect.fn("Code")(
  function* () {
    const code = yield* UiState.make("code", Schema.String, "")
    const done = yield* UiState.make("done", Schema.String, "")

    return { code, done, onComplete: (given: string) => UiState.set(done, given) }
  },
  Effect.map((props) => (
    <main>
      <OTPField
        id="code"
        label="Code"
        name="otp"
        length={4}
        kind="digits"
        value={props.code}
        onComplete={props.onComplete}
      />
      <OTPField
        id="word"
        label="Word"
        name="word"
        length={3}
        kind="letters"
        value={props.done}
        onComplete={props.onComplete}
      />
      <output aria-label="Done">{props.done}</output>
    </main>
  )),
)

export const Born = Effect.fn("Born")(
  function* () {
    const born = yield* UiState.make("born", Schema.String, "2026-11-30")

    return {
      born,
      shown: Reactive.map(born, (now) => `[${now}]`),
      onNext: UiState.set(born, "2027-01-02"),
    }
  },
  Effect.map((props) => (
    <main>
      <DateField
        id="born"
        label="Born"
        name="born"
        locale="en-GB"
        value={props.born}
        onChange={(day) => UiState.set(props.born, day)}
      />
      <button onClick={props.onNext}>Next year</button>
      <output aria-label="Kept">{props.shown}</output>
    </main>
  )),
)

export const City = Effect.fn("City")(
  function* () {
    const city = yield* UiState.make("city", Schema.String, "")

    return { city }
  },
  Effect.map((props) => (
    <main>
      <Autocomplete
        label="City"
        name="city"
        suggestions={["Paris", "Parma", "Prague"]}
        value={props.city}
      />
      <output aria-label="Chosen">{props.city}</output>
    </main>
  )),
)
