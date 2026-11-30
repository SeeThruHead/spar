import { Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Router } from "spar"
import type { Element } from "spar"

type Asked = AsyncResult.AsyncResult<{ readonly name: string }, unknown>

const nameIn = (result: Asked): string =>
  Option.match(AsyncResult.value(result), { onNone: () => "", onSome: (now) => now.name })

const statusIn = (result: Asked): string =>
  result.waiting
    ? "loading"
    : AsyncResult.match(result, {
        onInitial: () => "waiting",
        onFailure: () => "failed",
        onSuccess: () => "loaded",
      })

export const ProductView = (props: {
  readonly product: Asked
  readonly supplier: Asked
  readonly back: Router.Link
}) => (
  <main>
    <h1>
      <output aria-label="Product">{nameIn(props.product)}</output>
    </h1>
    <p>
      Product <output aria-label="Product status">{statusIn(props.product)}</output>
    </p>
    <p>
      Supplied by <output aria-label="Supplier">{nameIn(props.supplier)}</output>{" "}
      <output aria-label="Supplier status">{statusIn(props.supplier)}</output>
    </p>
    <a href={props.back.href} onClick={props.back.onClick}>
      Back to the shop
    </a>
  </main>
)

export const MissingView = ({ path }: { readonly path: string }) => (
  <main>
    <h1>Nothing at {path}</h1>
  </main>
)

export const SiteView = (props: {
  readonly cheese: Router.Link
  readonly bread: Router.Link
  readonly page: Element
}) => (
  <div>
    <nav aria-label="Products">
      <a href={props.cheese.href} onClick={props.cheese.onClick}>
        About the cheese
      </a>{" "}
      <a href={props.bread.href} onClick={props.bread.onClick}>
        About the bread
      </a>
    </nav>
    {props.page}
  </div>
)
