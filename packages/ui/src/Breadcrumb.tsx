import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Breadcrumb.ts"

export const Crumb = Schema.Struct({
  title: Schema.String,
  href: Schema.String,
  onClick: Props.Handler("click"),
})

export type Crumb = typeof Crumb.Type

export const Breadcrumb = Props.view({ label: Schema.String, crumbs: Schema.Array(Crumb) })(
  ({ label, crumbs }) => (
    <nav use={Headless.nav(label)} class="spar-breadcrumb">
      <ol>
        {Headless.trailOf(crumbs).map((crumb) => (
          <li key={crumb.href}>
            {crumb.isHere ? (
              <span use={Headless.here}>{crumb.title}</span>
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
