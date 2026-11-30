import type { Element, Reactive } from "spar"

export const SegmentView = (props: {
  readonly kind: string
  readonly label: Reactive.Reactive<string>
  readonly status: Reactive.Reactive<string>
  readonly inner: Element
}) => (
  <section class="segment" aria-label={props.kind}>
    <p>
      <strong>{props.kind}</strong> <output aria-label={`${props.kind} name`}>{props.label}</output>{" "}
      <output aria-label={`${props.kind} status`}>{props.status}</output>
    </p>
    {props.inner}
  </section>
)

export const DeepMissingView = ({ path }: { readonly path: string }) => (
  <p>Nothing more at {path}.</p>
)
