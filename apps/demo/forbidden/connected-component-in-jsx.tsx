import { Effect, Schema, pipe } from "effect"
import { View } from "spar"

class Missing extends Schema.TaggedError<Missing, { readonly brand: unique symbol }>()(
  "Missing",
  {},
) {}

const lookup = Effect.fail(new Missing())

export const Profile = pipe(
  Effect.fn("Profile")(
    function* (_props: { readonly id: string }) {
      return yield* lookup
    },
    Effect.map(() => <p>profile</p>),
  ),
  View.portal,
)

export const Page = () => (
  <main>
    <Profile id="ada" />
  </main>
)
