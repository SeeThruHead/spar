import { Schema } from "effect"
import { Props } from "spar"

export const Crumb = Schema.Struct({
  title: Schema.String,
  href: Schema.String,
  onClick: Props.Handler("click"),
})

export type Crumb = typeof Crumb.Type

const trailOf = (crumbs: ReadonlyArray<Crumb>) =>
  crumbs.map((crumb, index) => ({ ...crumb, isHere: index === crumbs.length - 1 }))

export const Breadcrumb = Props.view({ label: Schema.String, crumbs: Schema.Array(Crumb) })(
  ({ label, crumbs }) => (
    <nav class="spar-breadcrumb" aria-label={label}>
      <ol>
        {trailOf(crumbs).map((crumb) => (
          <li key={crumb.href}>
            {crumb.isHere ? (
              <span aria-current="page">{crumb.title}</span>
            ) : (
              <a href={crumb.href} onClick={crumb.onClick}>
                {crumb.title}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  ),
)
