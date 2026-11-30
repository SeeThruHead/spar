import { Schema } from "effect"
import { Form, Props } from "spar"
import * as Field from "./headless/Field.ts"
import * as Headless from "./headless/NumberField.ts"

export const NumberField = Props.view({
  id: Schema.String,
  label: Schema.String,
  min: Schema.Finite,
  max: Schema.Finite,
  step: Schema.Finite,
  field: Form.Field(Schema.String),
})(({ id, label, min, max, step, field }) => (
  <div class="spar-field">
    <label use={Field.label(id)}>{label}</label>
    <span class="spar-number">
      <button
        use={Headless.less({ label, field, bounds: { min, max, step } })}
        class="spar-button spar-quiet"
      >
        −
      </button>
      <input use={Headless.input(id, field, { min, max, step })} />
      <button
        use={Headless.more({ label, field, bounds: { min, max, step } })}
        class="spar-button spar-quiet"
      >
        +
      </button>
    </span>
    <p use={Field.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))
