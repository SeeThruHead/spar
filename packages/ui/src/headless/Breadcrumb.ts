import { Part } from "spar"

type Linked = { readonly href: string }

export const trailOf = <Crumb extends Linked>(crumbs: ReadonlyArray<Crumb>) =>
  crumbs.map((crumb, index) => ({ ...crumb, isHere: index === crumbs.length - 1 }))

export const nav = (label: string): Part.Part => Part.make({ "aria-label": label })

export const here: Part.Part = Part.make({ "aria-current": "page" })
