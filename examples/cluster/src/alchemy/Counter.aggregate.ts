import * as Domain from "@alchemy.run/domain"
import { Schema } from "effect"

export const max = 5

export class Added extends Domain.Event("Added", { by: Schema.Int }) {}

export class TooHigh extends Domain.Rejection("TooHigh", { max: Schema.Int }) {}

export class Add extends Domain.Command("Add", {
  input: { id: Schema.String, by: Schema.Int },
  events: [Added],
  rejects: [TooHigh],
}) {}

export class Counter extends Domain.Aggregate("Counter", {
  id: Schema.String,
  state: Schema.Struct({ count: Schema.Int }),
  initial: { count: 0 },
  commands: [Add],
  keyOf: (add) => add.id,
  decide: {
    Add: (now, add) =>
      now.count + add.by > max ? new TooHigh({ max }) : [new Added({ by: add.by })],
  },
  evolve: {
    Added: (now, added) => ({ count: now.count + added.by }),
  },
}) {}
