import { Effect, Schema } from "effect"
import { View } from "spar"

class Missing extends Schema.TaggedError<Missing, { readonly brand: unique symbol }>()(
  "Missing",
  {},
) {}

const lookup = Effect.fail(new Missing())

const Waiting = () => <p>waiting</p>

const Profile = Effect.fn("Profile")(
  function* () {
    return yield* lookup
  },
  Effect.map(() => <p>profile</p>),
)

export const Page = View.split(Waiting, () => Promise.resolve(Profile))
