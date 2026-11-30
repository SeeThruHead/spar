import { Effect, Schema } from "effect"

class Missing extends Schema.TaggedError<Missing, { readonly brand: unique symbol }>()(
  "Missing",
  {},
) {}

const lookup = Effect.fail(new Missing())

export const Profile = () => Effect.map(lookup, () => <p>profile</p>)

export const Page = () =>
  Effect.sync(() => (
    <main>
      <Profile />
    </main>
  ))
