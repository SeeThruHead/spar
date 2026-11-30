import { Schema } from "effect"
import { Props } from "spar"

export const Count = Props.view({ count: Props.Reactive(Schema.Int) })(() => <output />)
