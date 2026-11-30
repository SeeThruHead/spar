import { Effect, Schema } from "effect"
import { Component } from "spar"

class Missing extends Schema.TaggedError<Missing, { readonly brand: unique symbol }>()(
  "Missing",
  {},
) {}

const lookup = Effect.fail(new Missing())

export const Profile = Component.make(
  { id: Schema.String },
  function* Profile() {
    return yield* lookup
  },
  () => <p>profile</p>,
)

export const Page = Component.make({}, function Page() {
  return (
    <main>
      <Profile id="ada" />
    </main>
  )
})
