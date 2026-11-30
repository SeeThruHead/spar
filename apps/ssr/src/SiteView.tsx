import { Reactive, Router } from "spar"
import type { Element } from "spar"

export const ProductView = (props: {
  readonly name: Reactive.Reactive<string>
  readonly status: Reactive.Reactive<string>
  readonly supplier: Reactive.Reactive<string>
  readonly supplierStatus: Reactive.Reactive<string>
  readonly back: Router.Link
}) => (
  <main>
    <h1>
      <output aria-label="Product">{props.name}</output>
    </h1>
    <p>
      Product <output aria-label="Product status">{props.status}</output>
    </p>
    <p>
      Supplied by <output aria-label="Supplier">{props.supplier}</output>{" "}
      <output aria-label="Supplier status">{props.supplierStatus}</output>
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
