import { View } from "spar"

const draw = (props: { readonly count: number }) => <output>{props.count + 1}</output>

export const Count = View.of(draw)
