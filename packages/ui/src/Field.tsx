import { Schema } from "effect"
import { Props } from "spar"

export const describedBy = (id: string): string => `${id}-hint ${id}-problem`

export const Field = Props.view({
  id: Schema.String,
  label: Schema.String,
  hint: Schema.String,
  problem: Schema.String,
  children: Props.Element,
})(({ id, label, hint, problem, children }) => (
  <div class="spar-field">
    <label for={id}>{label}</label>
    {children}
    <p id={`${id}-hint`} class="spar-hint">
      {hint}
    </p>
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {problem}
    </p>
  </div>
))
