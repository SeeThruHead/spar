import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Field.ts"

export const Field = Props.view({
  id: Schema.String,
  label: Schema.String,
  hint: Schema.String,
  problem: Schema.String,
  children: Props.Element,
})(({ id, label, hint, problem, children }) => (
  <div class="spar-field">
    <label use={Headless.label(id)}>{label}</label>
    {children}
    <p use={Headless.hint(id)} class="spar-hint">
      {hint}
    </p>
    <p use={Headless.problem(id)} class="spar-problem">
      {problem}
    </p>
  </div>
))
