import { Reactive, Router } from "spar"
import type { Element } from "spar"

export const SegmentView = ({
  kind,
  label,
  inner,
}: {
  readonly kind: string
  readonly label: Reactive.Reactive<string>
  readonly inner: Element
}) => (
  <section>
    <p>
      {kind} <output data-kind={kind}>{label}</output>
    </p>
    {inner}
  </section>
)

export const ReportView = ({
  label,
  author,
}: {
  readonly label: Reactive.Reactive<string>
  readonly author: Reactive.Reactive<string>
}) => (
  <section>
    <h1>{label}</h1>
    <p>
      Written by <output id="author">{author}</output>
    </p>
  </section>
)

export const HomeView = ({ go }: { readonly go: Router.Link }) => (
  <p>
    <a id="go" href={go.href} onClick={go.onClick}>
      Open the report
    </a>
  </p>
)

export const NothingView = ({ path }: { readonly path: string }) => <p>Nothing at {path}</p>

export const ShellView = ({ page }: { readonly page: Element }) => <main>{page}</main>
