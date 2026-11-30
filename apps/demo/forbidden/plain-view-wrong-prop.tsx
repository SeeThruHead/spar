import { Reactive, View } from "spar"

const Count = View.of((props: { readonly count: number }) => <output>{props.count + 1}</output>)

export const Page = () => <Count count={Reactive.succeed("three")} />
