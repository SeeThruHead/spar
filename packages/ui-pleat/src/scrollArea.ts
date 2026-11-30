import { Style } from "@pleat/core"
import { border, ring } from "./shared.ts"

export const root = Style.make({ ...border, overflow: "auto", padding: "0.75rem" }).pipe(ring)
