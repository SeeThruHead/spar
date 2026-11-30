import { View } from "spar"

export const Count = View.of((props: { readonly count: number }) => {
  const next = props.count + 1

  return <output>{next}</output>
})
