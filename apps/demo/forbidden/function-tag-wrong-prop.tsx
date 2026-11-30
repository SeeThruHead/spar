import { Reactive } from "spar"

const Count = ({ count }: { readonly count: number }) => <output>{count + 1}</output>

export const Page = () => <Count count={Reactive.succeed("three")} />
