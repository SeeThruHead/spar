import { View } from "spar"

export const Badge = View.of(({ label }: { readonly label: string }) => (
  <p>{label === "" || <b>{label}</b>}</p>
))
