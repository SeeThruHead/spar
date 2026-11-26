import { Schema } from "effect"
import { View } from "spar"

export const DeepMissingView = View.make("DeepMissingView", { path: Schema.String }, ({ path }) => (
  <p>Nothing more at {path}.</p>
))
