import { Part } from "spar"

export const describedBy = (id: string): string => `${id}-hint ${id}-problem`

export const label = (id: string): Part.Part => Part.make({ for: id })

export const hint = (id: string): Part.Part => Part.make({ id: `${id}-hint` })

export const problem = (id: string): Part.Part => Part.make({ id: `${id}-problem`, role: "alert" })
