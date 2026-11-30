import { Style, When } from "@pleat/core"
import * as Button from "./button.ts"
import { chosen } from "./shared.ts"

export { list } from "./breadcrumb.ts"

export const step = Style.mergeAll([
  Button.base,
  Button.quiet,
  Style.make({}).pipe(Style.when(When.current, chosen)),
])
